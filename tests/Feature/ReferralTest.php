<?php

namespace Tests\Feature;

use App\Models\Referral;
use App\Models\User;
use App\Notifications\AdminNewUserSignupNotification;
use App\Notifications\ReferralSignupNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use NotificationChannels\WebPush\WebPushChannel;
use Tests\TestCase;

class ReferralTest extends TestCase
{
    use RefreshDatabase;

    private function register(array $attributes = []): void
    {
        $this->postJson(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'device_name' => 'test-device',
            'terms' => true,
            ...$attributes,
        ])
            ->assertOk();
    }

    private function newUser(): User
    {
        return User::query()
            ->where('email', 'test@example.com')
            ->firstOrFail();
    }

    private function mockGoogleUser(): void
    {
        $googleUser = Mockery::mock(SocialiteUser::class);
        $googleUser->shouldReceive('getId')->andReturn('google-user-123');
        $googleUser->shouldReceive('getEmail')->andReturn('google-user@example.com');
        $googleUser->shouldReceive('getName')->andReturn('Google User');
        $googleUser->shouldReceive('getAvatar')->andReturn('https://lh3.googleusercontent.com/a/avatar');

        $provider = Mockery::mock();
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($googleUser);
        $provider->shouldReceive('redirect')->andReturn(redirect('https://accounts.google.com/o/oauth2/auth'));

        Socialite::shouldReceive('driver')
            ->with('google')
            ->andReturn($provider);
    }

    public function test_registering_with_a_referral_code_credits_the_referrer(): void
    {
        Notification::fake();
        $admin = User::factory()->create(['email' => config('admin.email')]);
        $referrer = User::factory()->create(['name' => 'Akinyi']);

        $this->register(['ref' => $referrer->id]);

        $this->assertTrue($this
            ->newUser()
            ->referral
            ->referrer
            ->is($referrer));
        Notification::assertSentTo($referrer, ReferralSignupNotification::class);
        Notification::assertSentTo(
            $admin,
            AdminNewUserSignupNotification::class,
            fn (AdminNewUserSignupNotification $notification) => str_contains($notification->toWebPush($admin, $notification)->toArray()['body'], 'Referred by Akinyi'),
        );
    }

    public function test_an_unknown_or_malformed_referral_code_is_ignored(): void
    {
        $this->register(['ref' => 'not-a-uuid']);

        $this->assertDatabaseCount('referrals', 0);
    }

    public function test_a_user_cannot_refer_themselves(): void
    {
        $user = User::factory()->create();

        Referral::record($user->id, $user);

        $this->assertDatabaseCount('referrals', 0);
    }

    public function test_a_user_is_only_ever_credited_to_one_referrer(): void
    {
        [$first, $second, $referred] = User::factory()
            ->count(3)
            ->create();

        Referral::record($first->id, $referred);
        Referral::record($second->id, $referred);

        $this->assertSame($first->id, Referral::query()->sole()->referrer_id);
    }

    public function test_signing_up_with_google_through_a_referral_link_credits_the_referrer(): void
    {
        Notification::fake();
        $referrer = User::factory()->create();
        $this->mockGoogleUser();

        $this->get("/login/google/redirect?ref={$referrer->id}")
            ->assertCookie('referral_ref', $referrer->id);

        $this->withCookie('referral_ref', $referrer->id)
            ->get('/login/google/callback')
            ->assertCookieExpired('referral_ref');

        $this->assertSame(
            $referrer->id,
            User::query()
                ->where('email', 'google-user@example.com')
                ->firstOrFail()
                ->referral
                ->referrer_id
        );
        Notification::assertSentTo($referrer, ReferralSignupNotification::class);
    }

    public function test_the_referrer_can_switch_the_notification_off(): void
    {
        $referrer = User::factory()->create();
        $friend = User::factory()->create();
        $notification = new ReferralSignupNotification($friend);

        $this->assertSame(['database', 'broadcast', WebPushChannel::class, 'mail'], $notification->via($referrer));

        $this->actingAs($referrer, 'sanctum')
            ->putJson('/api/notification-preferences', [
                'preferences' => ['referral_signup' => ['inApp' => false, 'push' => false, 'email' => false]],
            ])
            ->assertOk();

        $this->assertSame([], $notification->via($referrer->fresh()));
    }

    public function test_users_see_their_own_referrals_and_count(): void
    {
        $user = User::factory()->create();
        $friend = User::factory()->create(['name' => 'Wanjiku']);
        Referral::record($user->id, $friend);
        Referral::record(User::factory()->create()->id, User::factory()->create());

        $this->actingAs($user, 'sanctum')
            ->getJson(route('referrals.mine'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.referredName', 'Wanjiku')
            ->assertJsonPath('meta.total', 1);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/auth')
            ->assertJsonPath('data.referralsCount', 1);
    }
}
