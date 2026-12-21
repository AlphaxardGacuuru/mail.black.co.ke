<?php

namespace Tests\Feature;

use App\Agents\CvCheckAgent;
use App\Models\AiUsage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Ai\Prompts\AgentPrompt;
use Tests\TestCase;

class CvCheckTest extends TestCase
{
    use RefreshDatabase;

    private const REPORT = [
        'is_cv' => true,
        'score' => 64,
        'verdict' => 'A solid accountant CV that undersells your audit work.',
        'strengths' => ['Six years of audit experience.', 'CPA(K) qualified.'],
        'gaps' => ['IFRS 9', 'Power BI'],
        'fixes' => ['Add your IFRS 9 work at KCB to your skills.'],
        'ats_issues' => ['Your contact details are in the page header.'],
    ];

    private function cv(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('Wanjiku CV.pdf', '%PDF-1.4 fake');
    }

    public function test_a_visitor_gets_a_report_without_an_account(): void
    {
        CvCheckAgent::fake([self::REPORT]);

        $this->post('/api/cv-check', ['cv' => $this->cv(), 'jobAd' => 'Accountant at Acme. Must know IFRS 9.'], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('message', 'CV Checked')
            ->assertJsonPath('data.score', 64)
            ->assertJsonPath('data.againstJob', true)
            ->assertJsonPath('data.gaps', ['IFRS 9', 'Power BI'])
            ->assertJsonPath('data.atsIssues', ['Your contact details are in the page header.']);

        CvCheckAgent::assertPrompted(fn (AgentPrompt $prompt) => str_contains($prompt->prompt, 'Must know IFRS 9.'));
        $this->assertDatabaseHas('ai_usages', ['feature' => AiUsage::FEATURE_CV_CHECK, 'user_id' => null]);
    }

    public function test_without_a_job_ad_the_cv_is_reviewed_on_its_own(): void
    {
        CvCheckAgent::fake([self::REPORT]);

        $this->post('/api/cv-check', ['cv' => $this->cv()], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.againstJob', false);

        CvCheckAgent::assertPrompted(fn (AgentPrompt $prompt) => str_contains($prompt->prompt, 'No job ad was given.'));
    }

    public function test_a_file_that_is_not_a_cv_is_turned_away(): void
    {
        CvCheckAgent::fake([['is_cv' => false, 'score' => 0, 'verdict' => '', 'strengths' => [], 'gaps' => [], 'fixes' => [], 'ats_issues' => []]]);

        $this->post('/api/cv-check', ['cv' => $this->cv()], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cv' => "doesn't look like a CV"]);
    }

    public function test_only_pdfs_are_checked(): void
    {
        CvCheckAgent::fake()->preventStrayPrompts();

        $this->post('/api/cv-check', ['cv' => UploadedFile::fake()->create('cv.docx', 10)], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cv']);
    }

    public function test_checks_stop_for_everyone_at_the_daily_limit(): void
    {
        config(['job_search.cv_check.daily_limit' => 1]);
        CvCheckAgent::fake([self::REPORT]);
        AiUsage::factory()->create(['feature' => AiUsage::FEATURE_CV_CHECK, 'user_id' => null]);

        $this->post('/api/cv-check', ['cv' => $this->cv()], ['Accept' => 'application/json'])
            ->assertTooManyRequests()
            ->assertJsonPath('message', "We've checked a lot of CVs today. Try again tomorrow.");

        CvCheckAgent::assertNeverPrompted();
    }

    public function test_each_visitor_gets_a_few_checks_an_hour(): void
    {
        CvCheckAgent::fake(array_fill(0, 3, self::REPORT));

        collect(range(1, 3))->each(fn () => $this->post('/api/cv-check', ['cv' => $this->cv()], ['Accept' => 'application/json'])
            ->assertOk());

        $this->post('/api/cv-check', ['cv' => $this->cv()], ['Accept' => 'application/json'])
            ->assertTooManyRequests();
    }
}
