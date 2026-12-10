<?php

namespace App\Http\Services;

use App\Models\Referral;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class ReferralService extends Service
{
    /**
     * $user's own referral history, most recent first.
     */
    public function mine(User $user, int $perPage): LengthAwarePaginator
    {
        return $user
            ->referralsMade()
            ->with('referred:id,name')
            ->latest()
            ->paginate($perPage);
    }

    /**
     * The users who've referred the most people.
     *
     * @return Collection<int, User>
     */
    public function leaderboard(int $limit = 20): Collection
    {
        return User::query()
            ->whereHas('referralsMade')
            ->withCount('referralsMade')
            ->orderByDesc('referrals_made_count')
            ->limit($limit)
            ->get();
    }

    /**
     * Every referral, most recent first, optionally narrowed by the
     * referrer's and/or the referred user's name or email.
     */
    public function recent(?string $referrer, ?string $referred, int $perPage): LengthAwarePaginator
    {
        return Referral::query()
            ->with(['referrer:id,name', 'referred:id,name'])
            ->when($referrer, function(Builder $query) use ($referrer) {
                $query->whereHas('referrer', fn (Builder $user) => $user->search($referrer));
            })
            ->when($referred, function(Builder $query) use ($referred) {
                $query->whereHas('referred', fn (Builder $user) => $user->search($referred));
            })
            ->latest()
            ->paginate($perPage);
    }
}
