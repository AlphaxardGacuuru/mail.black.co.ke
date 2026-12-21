<?php

namespace App\Http\Services;

use App\Agents\CvCheckAgent;
use App\Models\AiUsage;
use App\Services\AiUsageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Ai\Files\Document;
use Throwable;

/**
 * The free CV check on the public site. The CV is sent to the AI and
 * never stored.
 */
class CvCheckService
{
    public function __construct(protected AiUsageService $aiUsageService) {}

    /**
     * Checks across all visitors today have reached the cap on AI spend.
     */
    public function atDailyLimit(): bool
    {
        return AiUsage::query()
            ->where('feature', AiUsage::FEATURE_CV_CHECK)
            ->where('created_at', '>=', now()->startOfDay())
            ->count() >= (int) config('job_search.cv_check.daily_limit');
    }

    /**
     * The report, or null when the AI couldn't be reached.
     *
     * @return array{isCv: bool, againstJob: bool, score: int, verdict: string, strengths: array<int, string>, gaps: array<int, string>, fixes: array<int, string>, atsIssues: array<int, string>}|null
     */
    public function check(UploadedFile $cv, ?string $jobAd): ?array
    {
        $jobAd = Str::of((string) $jobAd)
            ->squish()
            ->limit((int) config('job_search.cv_check.max_job_ad_chars'), '')
            ->toString();

        try {
            $response = CvCheckAgent::make()
                ->prompt(
                    $jobAd === ''
                        ? 'Review this CV. No job ad was given.'
                        : "Review this CV against this job ad:\n\n{$jobAd}",
                    attachments: [Document::fromUpload($cv, 'application/pdf')],
                    model: config('job_search.model'),
                );
        } catch (Throwable $exception) {
            Log::warning('CV check failed', ['error' => $exception->getMessage()]);

            return null;
        }

        $this->aiUsageService->record(null, AiUsage::FEATURE_CV_CHECK, $response);

        $list = fn (string $key, int $max) => collect($response[$key] ?? [])
            ->map(fn ($item) => trim((string) $item))
            ->filter()
            ->take($max)
            ->values()
            ->all();

        return [
            'isCv' => (bool) ($response['is_cv'] ?? false),
            'againstJob' => $jobAd !== '',
            'score' => max(0, min(100, (int) ($response['score'] ?? 0))),
            'verdict' => trim((string) ($response['verdict'] ?? '')),
            'strengths' => $list('strengths', 3),
            'gaps' => $list('gaps', 5),
            'fixes' => $list('fixes', 5),
            'atsIssues' => $list('ats_issues', 3),
        ];
    }
}
