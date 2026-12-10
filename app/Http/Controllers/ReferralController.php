<?php

namespace App\Http\Controllers;

use App\Http\Services\ReferralService;
use App\Models\Referral;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferralController extends Controller
{
    public function __construct(protected ReferralService $service) {}

    /**
     * The authenticated user's own referral history, most recent first.
     */
    public function mine(Request $request): JsonResponse
    {
        $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $referrals = $this->service
            ->mine($request->user(), $request->integer('per_page', 20));

        return response()->json([
            'data' => $referrals
                ->getCollection()
                ->map(fn (Referral $referral) => [
                    'id' => $referral->id,
                    'referredName' => $referral->referred?->name,
                    'createdAt' => $referral->created_at->toIso8601String(),
                ]),
            'meta' => [
                'current_page' => $referrals->currentPage(),
                'last_page' => $referrals->lastPage(),
                'total' => $referrals->total(),
            ],
        ]);
    }
}
