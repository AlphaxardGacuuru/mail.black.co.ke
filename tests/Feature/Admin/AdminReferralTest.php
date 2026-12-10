<?php

namespace Tests\Feature\Admin;

use App\Models\Referral;
use App\Models\User;
use App\Notifications\ReferralSignupNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminReferralTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['email' => config('admin.email')]);
    }

    public function test_everyone_else_is_refused(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->getJson(route('admin.referrals.index'))
            ->assertForbidden();

        $this->actingAs($user, 'sanctum')
            ->getJson(route('admin.referrals.recent'))
            ->assertForbidden();

        $this->actingAs($user, 'sanctum')
            ->postJson(route('admin.users.referrer', $user), ['referrerId' => $user->id])
            ->assertForbidden();
    }

    public function test_admins_see_totals_the_leaderboard_and_history(): void
    {
        $admin = $this->admin();
        $top = User::factory()->create(['name' => 'Top Referrer']);
        $other = User::factory()->create(['name' => 'Other Referrer']);

        User::factory()
            ->count(2)
            ->create()
            ->each(fn (User $user) => Referral::record($top->id, $user));
        Referral::record($other->id, User::factory()->create(['name' => 'Kamau']));

        $this->actingAs($admin, 'sanctum')
            ->getJson(route('admin.referrals.index'))
            ->assertOk()
            ->assertJsonPath('data.totalReferrals', 3)
            ->assertJsonPath('data.totalReferrers', 2)
            ->assertJsonPath('data.leaderboard.0.name', 'Top Referrer')
            ->assertJsonPath('data.leaderboard.0.referralsCount', 2);

        $this->actingAs($admin, 'sanctum')
            ->getJson(route('admin.referrals.recent', ['referrer' => 'Other']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.referredName', 'Kamau');
    }

    public function test_the_users_list_shows_who_referred_whom(): void
    {
        $admin = $this->admin();
        $referrer = User::factory()->create(['name' => 'Referrer']);
        $referred = User::factory()->create(['name' => 'Referred']);
        Referral::record($referrer->id, $referred);

        $this->actingAs($admin, 'sanctum')
            ->getJson(route('admin.users.index', ['name' => 'Referred']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.referredBy.name', 'Referrer')
            ->assertJsonPath('data.0.referralsCount', 0);

        $this->actingAs($admin, 'sanctum')
            ->getJson(route('admin.users.index', ['name' => 'Referrer']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.referredBy', null)
            ->assertJsonPath('data.0.referralsCount', 1);
    }

    public function test_admins_can_credit_a_user_to_a_referrer_once(): void
    {
        Notification::fake();
        $admin = $this->admin();
        [$referrer, $user] = User::factory()
            ->count(2)
            ->create();

        $this->actingAs($admin, 'sanctum')
            ->postJson(route('admin.users.referrer', $user), ['referrerId' => $referrer->id])
            ->assertCreated();

        Notification::assertSentTo($referrer, ReferralSignupNotification::class);

        $this->actingAs($admin, 'sanctum')
            ->postJson(route('admin.users.referrer', $user), ['referrerId' => $admin->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('referrerId');

        $this->actingAs($admin, 'sanctum')
            ->postJson(route('admin.users.referrer', $referrer), ['referrerId' => $referrer->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('referrerId');

        $this->assertSame($referrer->id, $user->referral()->sole()->referrer_id);
    }
}
