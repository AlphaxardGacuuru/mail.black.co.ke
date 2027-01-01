<?php

namespace App\Services\Jobs\ApplicationForms;

use App\Agents\ApplicationFormAgent;
use App\Enums\ApplicationFormStatus;
use App\Enums\JobApplicationStatus;
use App\Models\AiUsage;
use App\Models\JobApplication;
use App\Models\JobBoard;
use App\Models\JobPosting;
use App\Models\JobSeekerProfile;
use App\Services\AiUsageService;
use App\Services\Cv\CvRenderer;
use App\Services\Jobs\JobMatcher;
use App\Services\Jobs\MyJobMagSource;
use App\Services\Jobs\SafePageFetcher;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

/**
 * Applying on an employer's own form. prepare() reads the form and
 * suggests an answer to each question, marked with how much the user has
 * to do: "filled" (from their profile), "check" (written by the AI),
 * "needs_you" (only they know it) or "optional". submit() fills the form
 * in with the answers they approved.
 */
class ApplicationFormService
{
    public const EFFORT_FILLED = 'filled';

    public const EFFORT_CHECK = 'check';

    public const EFFORT_NEEDS_YOU = 'needs_you';

    public const EFFORT_OPTIONAL = 'optional';

    // The uploads the app can give a form.
    public const FILE_CV = 'cv';

    public const FILE_COVER_LETTER = 'cover_letter';

    // Forms read by the browser extension, in the user's own browser.
    public const ADAPTER_EXTENSION = 'extension';

    // Longer lists of choices (every country, every university) are left
    // out of the AI prompt. The AI answers in its own words, which still
    // count when they match one of the choices.
    protected const MAX_PROMPT_OPTIONS = 300;

    protected const BLOCKERS = [
        'sign_in' => 'This site asks you to sign in before applying, so apply on the site.',
        'bot_wall' => 'This site turns away automated browsers, so apply on the site.',
        'no_form' => 'No application form was found on the page. Apply on the site.',
    ];

    public function __construct(
        protected BrowserService $browser,
        protected SafePageFetcher $fetcher,
        protected MyJobMagSource $myJobMag,
        protected AiUsageService $aiUsageService,
        protected JobMatcher $matcher,
        protected CvRenderer $renderer,
    ) {}

    public function prepare(JobApplication $application): void
    {
        $profile = $application->user->jobSeekerProfile;

        try {
            Storage::disk('local')->makeDirectory($this->directory($application));

            $url = $this->formUrl($application->posting);
            $result = $this->browser->inspect($url, $this->screenshotPath($application, 'form'));
        } catch (Throwable $exception) {
            Log::warning('Application form could not be read', ['application_id' => $application->id, 'error' => $exception->getMessage()]);

            $this->fail($application, ApplicationFormStatus::FAILED, "The application form couldn't be opened. Apply on the site.");

            return;
        }

        if (isset($result['error'])) {
            $this->fail($application, ApplicationFormStatus::FAILED, Str::limit($result['error'], 900));

            return;
        }

        if ($result['blocker'] ?? null) {
            $this->fail($application, ApplicationFormStatus::BLOCKED, self::BLOCKERS[$result['blocker']] ?? self::BLOCKERS['no_form']);

            return;
        }

        $this->ready($application, $profile, $result['url'], $result['fields'], $result['adapter'] ?? null, $result['captcha'] ?? null);
    }

    /**
     * The form as the browser extension read it in the user's own browser,
     * where sign-ins, bot walls and CAPTCHAs are theirs to get past.
     *
     * @param  array<int, array<string, mixed>>  $fields
     */
    public function prepareFromExtension(JobApplication $application, string $url, array $fields): void
    {
        $this->ready($application, $application->user->jobSeekerProfile, $url, $fields, self::ADAPTER_EXTENSION);
    }

    /**
     * The user submitted the form: here, or on the site with the extension.
     */
    public function markSubmitted(JobApplication $application): void
    {
        $application->update([
            'status' => JobApplicationStatus::APPLIED,
            'applied_at' => now(),
            'form_status' => ApplicationFormStatus::SUBMITTED,
            'form_error' => null,
            'form_submitted_at' => now(),
        ]);
    }

    /**
     * The CV to upload to the form, with the file name to give it.
     *
     * @return array{path: string, name: string}|null
     */
    public function cv(JobApplication $application): ?array
    {
        $profile = $application->user->jobSeekerProfile;
        $cv = $profile ? $application->cvToSend($profile) : null;

        return $cv ? ['path' => $cv['path'], 'name' => $this->cvFileName($cv['name'])] : null;
    }

    /**
     * The cover letter to upload to the form, as a PDF with the file name
     * to give it.
     *
     * @return array{contents: string, name: string}|null
     */
    public function coverLetter(JobApplication $application): ?array
    {
        $profile = $application->user->jobSeekerProfile;
        $letter = $profile ? $this->coverLetterText($application, $profile) : null;

        if ($letter === null) {
            return null;
        }

        $name = Str::of($profile->profile['full_name'] ?? $application->user->name)
            ->squish()
            ->toString();

        return [
            'contents' => $this->renderer->letterPdf($name, [
                $profile->sendingAccount()?->mailbox_address ?? $application->user->email,
                $profile->contactDetail('phone'),
            ], $letter),
            'name' => $this->cvFileName("{$name} Cover Letter.pdf"),
        ];
    }

    /**
     * The letter written for this job, else the user's own letter with
     * {company} and {role} filled in.
     */
    protected function coverLetterText(JobApplication $application, JobSeekerProfile $profile): ?string
    {
        return collect([
            $application->cover_letter,
            trim((string) $profile->cover_letter) !== ''
                ? $this->matcher->letterAsWritten($profile, $application->posting)['cover_letter']
                : null,
        ])
            ->map(fn (?string $letter) => trim((string) $letter))
            ->first(fn (string $letter) => $letter !== '');
    }

    /**
     * @param  array<int, array<string, mixed>>  $fields
     */
    protected function ready(JobApplication $application, JobSeekerProfile $profile, string $url, array $fields, ?string $adapter, ?string $captcha = null): void
    {
        // Self-apply jobs get no letter when matched, so one is written the
        // first time a form asks for it.
        if ($application->cover_letter === null && collect($fields)->contains(fn (array $field) => $this->asksForCoverLetter($field))) {
            $application->update($this->matcher->letter($profile, $application) ?? []);
        }

        $application->update([
            'form_status' => ApplicationFormStatus::READY,
            'form' => [
                'url' => $url,
                'adapter' => $adapter,
                'captcha' => $captcha,
                'fields' => $this->suggestAnswers($application, $profile, $fields),
            ],
            'form_error' => null,
            'form_prepared_at' => now(),
        ]);
    }

    /**
     * Saves the user's answers, and remembers the ones they typed for the
     * same questions on later forms.
     *
     * @param  array<string, ?string>  $answers  by question key
     */
    public function saveAnswers(JobApplication $application, array $answers): void
    {
        $limit = (int) config('job_search.application_forms.max_answer_chars');

        $fields = collect($application->form['fields'] ?? [])
            ->map(fn (array $field) => array_key_exists($field['key'], $answers) && $field['type'] !== 'file'
                ? [
                    ...$field,
                    'answer' => Str::limit(trim((string) $answers[$field['key']]), $limit, ''),
                    'edited' => ($field['edited'] ?? false) || trim((string) $answers[$field['key']]) !== (string) $field['answer'],
                ]
                : $field);

        $application->update(['form' => [...$application->form, 'fields' => $fields->all()]]);

        $this->remember($application->user->jobSeekerProfile, $fields);
    }

    /**
     * Required questions still without an answer.
     *
     * @return Collection<int, string>
     */
    public function unanswered(JobApplication $application): Collection
    {
        return collect($application->form['fields'] ?? [])
            ->filter(fn (array $field) => $field['required'] && trim((string) $field['answer']) === '')
            ->reject(fn (array $field) => $field['type'] === 'checkbox' && isset($field['group']))
            ->map(fn (array $field) => $field['label'] ?: 'An unlabelled question')
            ->values();
    }

    public function submit(JobApplication $application): void
    {
        $profile = $application->user->jobSeekerProfile;
        $fields = collect($application->form['fields'] ?? []);

        try {
            $result = $this->browser->submit(
                $application->form['url'],
                $fields
                    ->map(fn (array $field) => collect($field)
                        ->only(['key', 'label', 'type', 'required'])
                        ->all())
                    ->all(),
                $fields
                    ->mapWithKeys(fn (array $field) => [$field['key'] => (string) $field['answer']])
                    ->all(),
                $this->files($application, $profile),
                [
                    'filled' => $this->screenshotPath($application, 'filled'),
                    'confirmation' => $this->screenshotPath($application, 'confirmation'),
                ],
            );
        } catch (Throwable $exception) {
            Log::warning('Application form could not be submitted', ['application_id' => $application->id, 'error' => $exception->getMessage()]);

            $result = ['error' => "The application form couldn't be opened. Try again, or apply on the site."];
        }

        if ($result['captchaSolved'] ?? null) {
            $this->recordCaptchaSolve($application, $result['captchaSolved']);
        }

        if (! ($result['submitted'] ?? false)) {
            $this->fail($application, ApplicationFormStatus::SUBMIT_FAILED, Str::limit($result['error'] ?? 'The form was not submitted.', 900));

            return;
        }

        $this->markSubmitted($application);
    }

    /**
     * Rough minutes the user needs to finish the form: reading what the AI
     * wrote, and answering what only they know.
     *
     * @param  array<int, array<string, mixed>>  $fields
     */
    public static function minutesLeft(array $fields): int
    {
        $minutes = collect($fields)
            ->reject(fn (array $field) => $field['edited'] ?? false)
            ->sum(fn (array $field) => match ($field['effort']) {
                self::EFFORT_CHECK => $field['type'] === 'textarea' ? 1.5 : 0.25,
                self::EFFORT_NEEDS_YOU => trim((string) $field['answer']) !== ''
                    ? 0
                    : ($field['type'] === 'textarea' ? 4 : 0.75),
                default => 0,
            });

        return (int) ceil($minutes);
    }

    /**
     * The screenshots the browser took: the empty form, the form filled in,
     * and the page after submitting.
     */
    public function screenshotPath(JobApplication $application, string $name): string
    {
        return Storage::disk('local')->path("{$this->directory($application)}/{$name}.png");
    }

    public function hasScreenshot(JobApplication $application, string $name): bool
    {
        return Storage::disk('local')->exists("{$this->directory($application)}/{$name}.png");
    }

    /**
     * Where the form is. A MyJobMag advert links to it through
     * /apply-now/{id}; postings read before that link was kept get it from
     * their page again.
     */
    protected function formUrl(JobPosting $posting): string
    {
        if (! $posting->apply_url && $posting->board?->reader === JobBoard::READER_MYJOBMAG) {
            $posting->update([
                'apply_url' => $this->myJobMag->parseJobPage($this->fetcher->fetch($posting->url))['apply_url'],
            ]);
        }

        $url = $posting->apply_url ?: $posting->url;

        $this->fetcher->assertPublicUrl((string) $url);

        return $url;
    }

    /**
     * @param  array<int, array<string, mixed>>  $fields  as read from the form
     * @return array<int, array<string, mixed>>
     */
    protected function suggestAnswers(JobApplication $application, JobSeekerProfile $profile, array $fields): array
    {
        $fields = collect($fields)->map(fn (array $field) => [
            ...$field,
            'label' => Str::limit((string) $field['label'], 500, ''),
            // All of them, so the user can pick any choice the form has.
            'options' => (array) ($field['options'] ?? []),
            'answer' => '',
            'effort' => null,
            'note' => '',
        ]);

        $known = $fields->map(fn (array $field) => $this->knownAnswer($application, $profile, $field));
        $asked = $fields->filter(fn (array $field, int $index) => $known[$index] === null && $field['type'] !== 'file');
        $suggested = $asked->isEmpty() ? collect() : $this->askAi($application, $profile, $asked->values());

        return $fields
            ->map(function (array $field, int $index) use ($known, $suggested) {
                $answer = $known[$index] ?? $suggested->get($field['key']) ?? ['answer' => '', 'source' => 'unknown', 'note' => ''];
                $empty = trim($answer['answer']) === '';

                return [
                    ...$field,
                    'answer' => $answer['answer'],
                    'note' => $answer['note'],
                    'effort' => match (true) {
                        ! $empty && $answer['source'] === 'drafted' => self::EFFORT_CHECK,
                        ! $empty => self::EFFORT_FILLED,
                        (bool) $field['required'] => self::EFFORT_NEEDS_YOU,
                        default => self::EFFORT_OPTIONAL,
                    },
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Answers that need no AI: uploads, name and email, the contact
     * details on their profile, and the user's own answer to the same
     * question on an earlier form.
     *
     * @param  array<string, mixed>  $field
     * @return array{answer: string, source: string, note: string}|null
     */
    protected function knownAnswer(JobApplication $application, JobSeekerProfile $profile, array $field): ?array
    {
        $label = Str::lower((string) $field['label']);
        $name = Str::of($profile->profile['full_name'] ?? $application->user->name)
            ->squish()
            ->explode(' ');
        $known = fn (string $answer, string $note = '') => ['answer' => $answer, 'source' => 'known', 'note' => $note];

        if ($this->asksForCoverLetter($field)) {
            return $this->coverLetterAnswer($application, $profile, $field);
        }

        if ($field['type'] === 'file') {
            return $known(self::FILE_CV, 'Your CV');
        }

        $contactDetail = $profile->contactDetail($this->contactDetailKey($field, $label));
        $remembered = $profile->form_answers[$this->questionKey($label)]['answer'] ?? null;

        return match (true) {
            (bool) preg_match('/^(first|given) ?name/', $label) => $known($name->first()),
            (bool) preg_match('/^(last|sur|family) ?name/', $label) => $known($name->count() > 1 ? $name->last() : ''),
            (bool) preg_match('/^(full |your )?name$/', $label) => $known($name->implode(' ')),
            $field['type'] === 'email' || (bool) preg_match('/e-?mail/', $label) => $known(
                $profile->sendingAccount()?->mailbox_address ?? $application->user->email,
                'Replies come to your Black Mail inbox.',
            ),
            $contactDetail !== null => $known($contactDetail, 'From your profile'),
            $remembered !== null => $known($remembered, 'Your answer on an earlier form'),
            default => null,
        };
    }

    /**
     * An upload for a cover letter, or a box to paste one into.
     *
     * @param  array<string, mixed>  $field
     */
    protected function asksForCoverLetter(array $field): bool
    {
        $label = Str::lower((string) $field['label']);

        return match ($field['type']) {
            'file' => (bool) preg_match('/cover|letter|motivation/', $label),
            'textarea' => (bool) preg_match('/cover(ing)? letter|motivation(al)? letter/', $label),
            default => false,
        };
    }

    /**
     * The letter for this job: uploaded as a file, or pasted into the box.
     * One the AI wrote is marked for the user to check.
     *
     * @param  array<string, mixed>  $field
     * @return array{answer: string, source: string, note: string}|null
     */
    protected function coverLetterAnswer(JobApplication $application, JobSeekerProfile $profile, array $field): ?array
    {
        $letter = $this->coverLetterText($application, $profile);
        $source = $application->cover_letter !== null && ! $profile->sendsCoverLetterAsWritten() ? 'drafted' : 'known';
        $note = $source === 'drafted' ? 'Written for this job from your CV and cover letter.' : 'Your cover letter, as written.';

        return match (true) {
            $letter === null && $field['type'] === 'file' => ['answer' => '', 'source' => 'unknown', 'note' => "Your cover letter couldn't be written. Read the form again to retry."],
            $letter === null => null,
            $field['type'] === 'file' => ['answer' => self::FILE_COVER_LETTER, 'source' => $source, 'note' => $note],
            // Too long for the box, so the AI writes a shorter answer.
            ($field['maxLength'] ?? null) && mb_strlen($letter) > $field['maxLength'] => null,
            default => ['answer' => $letter, 'source' => $source, 'note' => $note],
        };
    }

    /**
     * Which of the profile's contact details a typed question asks for.
     *
     * @param  array<string, mixed>  $field
     */
    protected function contactDetailKey(array $field, string $label): ?string
    {
        if ($field['options'] !== [] || in_array($field['type'], ['file', 'textarea', 'checkbox', 'radio'], true)) {
            return null;
        }

        return match (true) {
            $field['type'] === 'tel' || (bool) preg_match('/phone|mobile|telephone|cell ?number|whatsapp/', $label) => 'phone',
            (bool) preg_match('/linked ?in/', $label) => 'linkedin',
            (bool) preg_match('/git ?hub/', $label) => 'github',
            (bool) preg_match('/twitter|^x( profile| handle| url|$)/', $label) => 'twitter',
            (bool) preg_match('/portfolio|^(personal )?(website|site|blog)|(personal|your) (website|site|blog)/', $label) => 'portfolio',
            (bool) preg_match('/^(current |your )?(location|city|town)|where are you (based|located)|city of residence/', $label) => 'location',
            default => null,
        };
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $fields
     * @return Collection<string, array{answer: string, source: string, note: string}>
     */
    protected function askAi(JobApplication $application, JobSeekerProfile $profile, Collection $fields): Collection
    {
        $posting = $application->posting;

        try {
            $response = ApplicationFormAgent::make()
                ->prompt(
                    collect([
                        'Candidate CV:',
                        json_encode($profile->profile ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
                        'Contact details: '.(collect($profile->contact_details ?? [])
                            ->map(fn (string $value, string $key) => "{$key}: {$value}")
                            ->implode(', ') ?: 'none given'),
                        'Preferred locations: '.(implode(', ', $profile->preference('locations')) ?: 'any'),
                        "Job:\n".collect([
                            "Title: {$posting->title}",
                            $posting->company ? "Company: {$posting->company}" : null,
                            $posting->location ? "Location: {$posting->location}" : null,
                            'Description: '.Str::limit((string) $posting->description, 4000, ' [...]'),
                        ])->filter()->implode("\n"),
                        "Questions:\n".$fields
                            ->map(fn (array $field) => collect($field)
                                ->only(['key', 'label', 'type', 'required', 'options', 'group', 'maxLength'])
                                ->when(count($field['options']) > self::MAX_PROMPT_OPTIONS, fn (Collection $question) => $question
                                    ->forget('options'))
                                ->filter(fn ($value) => $value !== null && $value !== [])
                                ->all())
                            ->toJson(JSON_UNESCAPED_UNICODE),
                    ])->implode("\n\n"),
                    model: config('job_search.model'),
                );
        } catch (Throwable $exception) {
            Log::warning('Application form answers failed', ['application_id' => $application->id, 'error' => $exception->getMessage()]);

            return collect();
        }

        $this->aiUsageService->record($application->user_id, AiUsage::FEATURE_APPLICATION_FORM, $response, $application);

        $byKey = $fields->keyBy('key');

        return collect($response['answers'] ?? [])
            ->filter(fn ($answer) => is_array($answer) && $byKey->has($answer['key'] ?? null))
            ->mapWithKeys(function (array $answer) use ($byKey) {
                $field = $byKey[$answer['key']];
                $text = trim((string) ($answer['answer'] ?? ''));

                // A choice that isn't one of the form's choices can't be
                // picked, so it's left for the user.
                if ($field['options'] !== [] && $text !== '') {
                    $text = collect($field['options'])->first(fn (string $option) => Str::lower($option) === Str::lower($text)) ?? '';
                }

                return [$answer['key'] => [
                    'answer' => $text === '' ? '' : Str::limit($text, (int) config('job_search.application_forms.max_answer_chars'), ''),
                    'source' => $text === '' ? 'unknown' : (string) ($answer['source'] ?? 'drafted'),
                    'note' => Str::limit(trim((string) ($answer['note'] ?? '')), 200, ''),
                ]];
            });
    }

    /**
     * Keeps the user's short typed answers (phone number, notice period,
     * salary) by question, newest first.
     *
     * @param  Collection<int, array<string, mixed>>  $fields
     */
    protected function remember(JobSeekerProfile $profile, Collection $fields): void
    {
        $typed = $fields
            ->filter(fn (array $field) => ($field['edited'] ?? false) || $field['effort'] === self::EFFORT_NEEDS_YOU)
            ->filter(fn (array $field) => ! in_array($field['type'], ['file', 'textarea', 'checkbox'], true))
            ->filter(fn (array $field) => $field['label'] !== '' && trim((string) $field['answer']) !== '' && mb_strlen($field['answer']) <= 300)
            ->mapWithKeys(fn (array $field) => [$this->questionKey($field['label']) => [
                'label' => $field['label'],
                'answer' => $field['answer'],
            ]]);

        if ($typed->isEmpty()) {
            return;
        }

        $profile->update([
            'form_answers' => $typed
                ->union(collect($profile->form_answers ?? [])->except($typed->keys()))
                ->take((int) config('job_search.application_forms.remembered_answers'))
                ->all(),
        ]);
    }

    /**
     * The same question worded with different punctuation or case gives
     * the same key.
     */
    protected function questionKey(string $label): string
    {
        return Str::of($label)
            ->lower()
            ->replaceMatches('/[^\p{L}\p{N}]+/u', ' ')
            ->squish()
            ->limit(150, '')
            ->toString();
    }

    /**
     * The uploads under the names the employer sees: the CV (the one
     * tailored to this job, else the revamped one, else the uploaded one),
     * and the cover letter when the form asks for it.
     *
     * @return array<string, string>
     */
    protected function files(JobApplication $application, ?JobSeekerProfile $profile): array
    {
        $cv = $profile ? $application->cvToSend($profile) : null;
        $coverLetter = collect($application->form['fields'] ?? [])
            ->contains(fn (array $field) => $field['type'] === 'file' && $field['answer'] === self::FILE_COVER_LETTER)
                ? $this->coverLetter($application)
                : null;
        $paths = collect([
            self::FILE_CV => $cv ? $this->cvFileName($cv['name']) : null,
            self::FILE_COVER_LETTER => $coverLetter['name'] ?? null,
        ])
            ->filter()
            ->map(fn (string $name) => "{$this->directory($application)}/upload/{$name}");

        if ($cv) {
            Storage::disk('local')->delete($paths[self::FILE_CV]);
            Storage::disk('local')->copy($cv['path'], $paths[self::FILE_CV]);
        }

        if ($coverLetter) {
            Storage::disk('local')->put($paths[self::FILE_COVER_LETTER], $coverLetter['contents']);
        }

        return $paths
            ->map(fn (string $path) => Storage::disk('local')->path($path))
            ->all();
    }

    protected function recordCaptchaSolve(JobApplication $application, string $type): void
    {
        $settings = config('job_search.application_forms.captcha');

        $this->aiUsageService->recordService(
            $application->user_id,
            AiUsage::FEATURE_CAPTCHA_SOLVE,
            $settings['provider'],
            $type,
            (int) round((float) $settings['price_per_1000'] * 1000),
            $application,
        );
    }

    protected function fail(JobApplication $application, ApplicationFormStatus $status, string $message): void
    {
        $application->update([
            'form_status' => $status,
            'form_error' => $message,
        ]);
    }

    protected function cvFileName(string $name): string
    {
        return Str::of($name)
            ->basename()
            ->replaceMatches('/[^\w.\- ]+/u', '')
            ->whenEmpty(fn () => Str::of('CV.pdf'))
            ->toString();
    }

    protected function directory(JobApplication $application): string
    {
        return "application-forms/{$application->id}";
    }
}
