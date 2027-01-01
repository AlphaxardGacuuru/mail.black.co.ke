<?php

namespace Tests\Feature;

use App\Agents\ApplicationFormAgent;
use App\Enums\ApplicationFormStatus;
use App\Enums\JobApplicationStatus;
use App\Http\Controllers\Settings\BrowserExtensionController;
use App\Models\JobApplication;
use App\Models\JobPosting;
use App\Models\JobSeekerProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BrowserExtensionTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private const FIELDS = [
        ['key' => 'text-firstname', 'type' => 'text', 'label' => 'First Name', 'required' => true, 'options' => []],
        ['key' => 'textarea-why', 'type' => 'textarea', 'label' => 'Why do you want this job?', 'required' => true, 'options' => []],
        ['key' => 'select-notice', 'type' => 'select', 'label' => 'Notice period', 'required' => false, 'options' => ['1 month', '3 months']],
        ['key' => 'file-resume', 'type' => 'file', 'label' => 'Resume', 'required' => true, 'options' => [], 'accept' => '.pdf'],
    ];

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
        Storage::disk('local')->put('job-search/cv/wanjiku.pdf', '%PDF-1.4 fake');

        $this->user = User::factory()->create(['name' => 'Wanjiku Muhandi']);

        JobSeekerProfile::create([
            'user_id' => $this->user->id,
            'consented_at' => now(),
            'cv_path' => 'job-search/cv/wanjiku.pdf',
            'cv_original_name' => 'Wanjiku CV.pdf',
            'profile' => ['full_name' => 'Wanjiku Muhandi', 'headline' => 'Accountant'],
        ]);
    }

    private function manualApplication(?User $user = null): JobApplication
    {
        $posting = JobPosting::create([
            'source' => JobPosting::SOURCE_BOARD,
            'fingerprint' => JobPosting::fingerprint('test', 'Accountant'.uniqid()),
            'title' => 'Accountant',
            'company' => 'Acme Ltd',
            'description' => 'We need an accountant.',
            'url' => 'https://acme.example.com/jobs/accountant',
            'details_fetched_at' => now(),
        ]);

        return JobApplication::create([
            'user_id' => ($user ?? $this->user)->id,
            'job_posting_id' => $posting->id,
            'status' => JobApplicationStatus::APPLY_MANUALLY,
        ]);
    }

    public function test_connecting_hands_the_extension_a_token_of_its_own(): void
    {
        $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/browser-extension')
            ->assertOk()
            ->assertJsonPath('data.connected', false);

        $first = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/browser-extension')
            ->assertOk()
            ->assertJsonPath('message', 'Extension Connected')
            ->json('token');

        $second = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/browser-extension')
            ->json('token');

        // Connecting again replaces the old token.
        $this->assertNotSame($first, $second);
        $this->assertSame(1, $this->user->tokens()->where('name', BrowserExtensionController::TOKEN_NAME)->count());

        $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/browser-extension')
            ->assertJsonPath('data.connected', true);
    }

    public function test_the_extension_token_reads_the_users_applications(): void
    {
        $this->manualApplication();
        $token = $this->user->createToken(BrowserExtensionController::TOKEN_NAME)->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/job-applications?tab=manual')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_disconnecting_revokes_only_the_extension_token(): void
    {
        $this->user->createToken('web');
        $this->user->createToken(BrowserExtensionController::TOKEN_NAME);

        $this->actingAs($this->user, 'sanctum')
            ->deleteJson('/api/browser-extension')
            ->assertOk()
            ->assertJsonPath('message', 'Extension Disconnected');

        $this->assertSame(['web'], $this->user->tokens()->pluck('name')->all());
    }

    public function test_a_form_read_by_the_extension_gets_suggested_answers(): void
    {
        $application = $this->manualApplication();

        ApplicationFormAgent::fake([['answers' => [
            ['key' => 'textarea-why', 'answer' => 'I have six years in audit.', 'source' => 'drafted', 'note' => ''],
            ['key' => 'select-notice', 'answer' => '1 month', 'source' => 'known', 'note' => ''],
        ]]]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/read", [
                'url' => 'https://boards.greenhouse.io/acme/jobs/12',
                'fields' => [
                    ...self::FIELDS,
                    ['key' => 'password-password', 'type' => 'password', 'label' => 'Password', 'required' => true, 'options' => []],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Form Read')
            ->assertJsonPath('data.form.status', 'ready')
            ->assertJsonPath('data.form.url', 'https://boards.greenhouse.io/acme/jobs/12')
            ->assertJsonCount(4, 'data.form.fields')
            ->assertJsonPath('data.form.fields.0.answer', 'Wanjiku')
            ->assertJsonPath('data.form.fields.1.answer', 'I have six years in audit.')
            ->assertJsonPath('data.form.fields.1.effort', 'check')
            ->assertJsonPath('data.form.fields.2.answer', '1 month')
            ->assertJsonPath('data.form.fields.3.answer', 'cv');

        $this->assertSame('extension', $application->fresh()->form['adapter']);
    }

    public function test_a_long_list_of_choices_is_kept_whole(): void
    {
        $application = $this->manualApplication();
        $countries = collect(range(1, 400))
            ->map(fn (int $number) => "Country {$number}")
            ->push('Kenya')
            ->all();

        ApplicationFormAgent::fake([['answers' => [
            ['key' => 'select-country', 'answer' => 'kenya', 'source' => 'known', 'note' => ''],
        ]]]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/read", [
                'url' => 'https://boards.greenhouse.io/acme/jobs/12',
                'fields' => [
                    ['key' => 'select-country', 'type' => 'select', 'label' => 'Country', 'required' => true, 'options' => $countries],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(401, 'data.form.fields.0.options')
            ->assertJsonPath('data.form.fields.0.answer', 'Kenya');
    }

    public function test_reading_a_form_checks_what_the_extension_sends(): void
    {
        $application = $this->manualApplication();

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/read", [
                'url' => 'javascript:alert(1)',
                'fields' => [],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['url', 'fields']);

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/read", [
                'url' => 'https://acme.example.com/apply',
                'fields' => [self::FIELDS[0], self::FIELDS[0]],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('fields.0.key');
    }

    public function test_only_the_owner_can_use_an_application(): void
    {
        $application = $this->manualApplication(User::factory()->create());

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/read", [
                'url' => 'https://acme.example.com/apply',
                'fields' => self::FIELDS,
            ])
            ->assertNotFound();

        $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/job-applications/{$application->id}/form/cv")
            ->assertNotFound();
    }

    public function test_the_extension_downloads_the_cv(): void
    {
        $application = $this->manualApplication();

        $response = $this->actingAs($this->user, 'sanctum')
            ->get("/api/job-applications/{$application->id}/form/cv")
            ->assertOk()
            ->assertDownload('Wanjiku CV.pdf');

        $this->assertSame('%PDF-1.4 fake', $response->streamedContent());
    }

    public function test_submitting_on_the_site_marks_the_job_applied(): void
    {
        $application = $this->manualApplication();

        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/submitted")
            ->assertOk()
            ->assertJsonPath('message', 'Marked As Applied')
            ->assertJsonPath('data.status', 'applied')
            ->assertJsonPath('data.form.status', 'submitted');

        $this->assertNotNull($application->fresh()->applied_at);

        // Nothing more to do once it's applied.
        $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/job-applications/{$application->id}/form/submitted")
            ->assertUnprocessable();

        $this->assertSame(ApplicationFormStatus::SUBMITTED, $application->fresh()->form_status);
    }
}
