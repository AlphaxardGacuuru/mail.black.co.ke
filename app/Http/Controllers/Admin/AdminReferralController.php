<?php

namespace App\Http\Controllers\Admin;

use App\Events\ReferralAttachedEvent;
use App\Http\Controllers\Controller;
use App\Http\Services\ReferralService;
use App\Models\Referral;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AdminReferralController extends Controller
{
    public function __construct(protected ReferralService $service) {}

    /**
     * Totals and a leaderboard of top referrers. The full history is
     * paginated separately via recent().
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => [
                ...Referral::summary(),
                'leaderboard' => $this->service
                    ->leaderboard()
                    ->map(fn (User $user) => [
                        'userId' => $user->id,
                        'name' => $user->name,
                        'avatar' => $user->avatar,
                        'referralsCount' => $user->referrals_made_count,
                    ]),
            ],
        ]);
    }

    /**
     * Paginated referral history, most recent first, optionally narrowed
     * by the referrer's and/or the referred user's name or email.
     */
    public function recent(Request $request): JsonResponse
    {
        $request->validate([
            'referrer' => ['nullable', 'string', 'max:255'],
            'referred' => ['nullable', 'string', 'max:255'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $referrals = $this->service
            ->recent(
                $request->input('referrer'),
                $request->input('referred'),
                $request->integer('per_page', 20),
            );

        return response()->json([
            'data' => $referrals
                ->getCollection()
                ->map(fn (Referral $referral) => [
                    'id' => $referral->id,
                    'referrerName' => $referral->referrer?->name,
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

    /**
     * Credit $user to a referrer by hand, for someone who signed up without
     * using a referral link. Same rules as Referral::record(): no
     * self-referral, and a user can only ever be referred once. The
     * referrer is notified via ReferralAttachedEvent, the same notification
     * as a signup through their link.
     */
    public function attach(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'referrerId' => ['required', 'string', 'exists:users,id'],
        ]);

        if ($data['referrerId'] === $user->id) {
            throw ValidationException::withMessages([
                'referrerId' => 'A user can\'t refer themselves.',
            ]);
        }

        if ($user
            ->referral()
            ->exists()) {
            throw ValidationException::withMessages([
                'referrerId' => "{$user->name} is already credited to a referrer.",
            ]);
        }

        $referral = Referral::query()
            ->create([
                'referrer_id' => $data['referrerId'],
                'referred_id' => $user->id,
            ]);

        ReferralAttachedEvent::dispatch($referral);

        return response()->json([
            'data' => [
                'id' => $referral->id,
                'referrerName' => $referral->referrer?->name,
                'referredName' => $user->name,
            ],
        ], 201);
    }
}
