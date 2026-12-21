<?php

namespace App\Http\Controllers\Jobs;

use App\Http\Controllers\Controller;
use App\Http\Services\CvCheckService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * The free CV check on the public site: no account needed.
 */
class CvCheckController extends Controller
{
    public function __construct(protected CvCheckService $cvCheckService) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'cv' => 'required|file|mimes:pdf|mimetypes:application/pdf|max:'.config('job_search.max_cv_kilobytes'),
            'jobAd' => 'nullable|string|max:20000',
        ]);

        abort_if($this->cvCheckService->atDailyLimit(), 429, "We've checked a lot of CVs today. Try again tomorrow.");

        $report = $this->cvCheckService->check($request->file('cv'), $validated['jobAd'] ?? null);

        abort_if($report === null, 503, "Your CV couldn't be checked just now. Try again in a minute.");

        if (! $report['isCv']) {
            throw ValidationException::withMessages(['cv' => ["That file doesn't look like a CV. Upload your CV as a PDF."]]);
        }

        return response()->json([
            'message' => 'CV Checked',
            'data' => $report,
        ]);
    }
}
