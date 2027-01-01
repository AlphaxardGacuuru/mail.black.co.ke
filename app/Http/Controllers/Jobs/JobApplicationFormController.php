<?php

namespace App\Http\Controllers\Jobs;

use App\Enums\ApplicationFormStatus;
use App\Enums\JobApplicationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\JobApplicationResource;
use App\Jobs\PrepareApplicationFormJob;
use App\Jobs\SubmitApplicationFormJob;
use App\Models\JobApplication;
use App\Services\Jobs\ApplicationForms\ApplicationFormService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Applying on the employer's own form, for matches without an apply email:
 * prepare reads the form and suggests answers, the user edits them, and
 * submit fills the form in and sends it.
 */
class JobApplicationFormController extends Controller
{
    public function __construct(protected ApplicationFormService $applicationFormService) {}

    /**
     * Reads the form (again) in the background.
     */
    public function prepare(Request $request, string $id): JsonResponse
    {
        $application = $this->application($request, $id);

        if (in_array($application->form_status, [ApplicationFormStatus::PREPARING, ApplicationFormStatus::SUBMITTING], true)) {
            throw ValidationException::withMessages(['form' => ['This form is already being worked on.']]);
        }

        if (! $request->user()->jobSeekerProfile?->cv_path) {
            throw ValidationException::withMessages(['form' => ['Upload your CV in Settings first.']]);
        }

        $application->update([
            'form_status' => ApplicationFormStatus::PREPARING,
            'form_error' => null,
        ]);

        PrepareApplicationFormJob::dispatch($application->id);

        return response()->json([
            'message' => 'Preparing Application',
            'data' => JobApplicationResource::make($application->load('posting.board')),
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $application = $this->application($request, $id, [ApplicationFormStatus::READY, ApplicationFormStatus::SUBMIT_FAILED]);

        $this->applicationFormService->saveAnswers($application, $this->answers($request));

        return response()->json([
            'message' => 'Answers Saved',
            'data' => JobApplicationResource::make($application->load('posting.board')),
        ]);
    }

    /**
     * Saves any last edits and submits the form in the background.
     */
    public function submit(Request $request, string $id): JsonResponse
    {
        $application = $this->application($request, $id, [ApplicationFormStatus::READY, ApplicationFormStatus::SUBMIT_FAILED]);

        $this->applicationFormService->saveAnswers($application, $this->answers($request));

        $unanswered = $this->applicationFormService->unanswered($application);

        if ($unanswered->isNotEmpty()) {
            throw ValidationException::withMessages([
                'answers' => ['Answer these first: '.$unanswered->take(5)->implode('; ')],
            ]);
        }

        if (($application->form['captcha'] ?? null) && ! config('job_search.application_forms.captcha.key')) {
            throw ValidationException::withMessages([
                'form' => ['This form has a CAPTCHA, which only you can fill in. Copy your answers and apply on the site.'],
            ]);
        }

        $application->update([
            'form_status' => ApplicationFormStatus::SUBMITTING,
            'form_error' => null,
        ]);

        SubmitApplicationFormJob::dispatch($application->id);

        return response()->json([
            'message' => 'Submitting Application',
            'data' => JobApplicationResource::make($application->load('posting.board')),
        ]);
    }

    /**
     * The form as the browser extension read it on the user's screen. The
     * answers are suggested straight away, since the user is waiting in
     * front of the form.
     */
    public function read(Request $request, string $id): JsonResponse
    {
        $application = $this->application($request, $id);

        if (in_array($application->form_status, [ApplicationFormStatus::PREPARING, ApplicationFormStatus::SUBMITTING], true)) {
            throw ValidationException::withMessages(['form' => ['This form is already being worked on.']]);
        }

        if (! $request->user()->jobSeekerProfile?->cv_path) {
            throw ValidationException::withMessages(['form' => ['Upload your CV in Settings first.']]);
        }

        $validated = $request->validate([
            'url' => 'required|url:http,https|max:2000',
            'fields' => 'required|array|min:1|max:200',
            'fields.*.key' => 'required|string|max:120|distinct',
            'fields.*.type' => 'required|string|alpha_dash|max:30',
            'fields.*.label' => 'nullable|string|max:1000',
            'fields.*.required' => 'boolean',
            'fields.*.options' => 'array|max:2000',
            'fields.*.options.*' => 'nullable|string|max:500',
            'fields.*.group' => 'nullable|string|max:500',
            'fields.*.accept' => 'nullable|string|max:200',
            'fields.*.maxLength' => 'nullable|integer|min:1',
        ]);

        $this->applicationFormService->prepareFromExtension(
            $application,
            $validated['url'],
            collect($validated['fields'])
                // Passwords belong to a sign-in, never to the application.
                ->reject(fn (array $field) => $field['type'] === 'password')
                ->map(fn (array $field) => [
                    'key' => $field['key'],
                    'type' => $field['type'],
                    'label' => (string) ($field['label'] ?? ''),
                    'required' => (bool) ($field['required'] ?? false),
                    'options' => collect($field['options'] ?? [])
                        ->map(fn (?string $option) => (string) $option)
                        ->all(),
                    'group' => $field['group'] ?? null,
                    'accept' => $field['accept'] ?? null,
                    'maxLength' => $field['maxLength'] ?? null,
                ])
                ->values()
                ->all(),
        );

        return response()->json([
            'message' => 'Form Read',
            'data' => JobApplicationResource::make($application->load('posting.board')),
        ]);
    }

    /**
     * The CV the browser extension uploads to the form.
     */
    public function cv(Request $request, string $id): StreamedResponse
    {
        $cv = $this->applicationFormService->cv($this->application($request, $id));

        abort_unless($cv && Storage::disk('local')->exists($cv['path']), 404, 'Upload your CV in Settings first.');

        return Storage::disk('local')->download($cv['path'], $cv['name']);
    }

    /**
     * The cover letter the browser extension uploads to the form.
     */
    public function coverLetter(Request $request, string $id): Response
    {
        $coverLetter = $this->applicationFormService->coverLetter($this->application($request, $id));

        abort_unless($coverLetter, 404, 'Add your cover letter in Settings first.');

        return response($coverLetter['contents'], 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => HeaderUtils::makeDisposition(HeaderUtils::DISPOSITION_ATTACHMENT, $coverLetter['name'], Str::ascii($coverLetter['name'])),
        ]);
    }

    /**
     * The user submitted the form on the site, with the browser extension.
     */
    public function submitted(Request $request, string $id): JsonResponse
    {
        $application = $this->application($request, $id);

        $this->applicationFormService->markSubmitted($application);

        return response()->json([
            'message' => 'Marked As Applied',
            'data' => JobApplicationResource::make($application->load('posting.board')),
        ]);
    }

    /**
     * A screenshot the browser took, by signed link (an <img> can't send
     * the bearer token).
     */
    public function screenshot(string $id, string $name): BinaryFileResponse
    {
        $application = JobApplication::query()->findOrFail($id);

        abort_unless($this->applicationFormService->hasScreenshot($application, $name), 404);

        return response()->file($this->applicationFormService->screenshotPath($application, $name), [
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }

    /**
     * @param  array<int, ApplicationFormStatus>|null  $formStatuses
     */
    protected function application(Request $request, string $id, ?array $formStatuses = null): JobApplication
    {
        $application = $request->user()
            ->jobApplications()
            ->with('posting.board')
            ->findOrFail($id);

        if ($application->status !== JobApplicationStatus::APPLY_MANUALLY
            || ($formStatuses && ! in_array($application->form_status, $formStatuses, true))) {
            throw ValidationException::withMessages([
                'form' => ['This application can no longer be changed.'],
            ]);
        }

        return $application;
    }

    /**
     * @return array<string, ?string>
     */
    protected function answers(Request $request): array
    {
        return $request->validate([
            'answers' => 'sometimes|array|max:200',
            'answers.*' => 'nullable|string|max:'.config('job_search.application_forms.max_answer_chars'),
        ])['answers'] ?? [];
    }
}
