<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessRouteExists('register');
    }

    public function test_registration_screen_can_be_rendered()
    {
        $this->get(route('register'))
            ->assertOk();
    }

    public function test_new_users_can_register()
    {
        $this->postJson(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'device_name' => 'web',
            'terms' => true,
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Registered Successfully');

        $user = User::query()
            ->where('email', 'test@example.com')
            ->firstOrFail();

        $this->assertNotNull($user->terms_accepted_at);
    }

    public function test_registration_requires_accepting_the_terms(): void
    {
        $this->postJson(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'device_name' => 'web',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['terms' => 'Please accept the Terms of Service and Privacy Policy to continue.']);

        $this->assertDatabaseMissing('users', ['email' => 'test@example.com']);
    }

    public function test_new_google_accounts_record_when_the_terms_were_accepted(): void
    {
        Notification::fake();

        $googleUser = Mockery::mock(SocialiteUser::class);
        $googleUser
            ->shouldReceive('getId')
            ->andReturn('google-user-123');
        $googleUser
            ->shouldReceive('getEmail')
            ->andReturn('google-user@example.com');
        $googleUser
            ->shouldReceive('getName')
            ->andReturn('Google User');
        $googleUser
            ->shouldReceive('getAvatar')
            ->andReturn('https://lh3.googleusercontent.com/a/avatar');

        $provider = Mockery::mock();
        $provider
            ->shouldReceive('stateless')
            ->andReturnSelf();
        $provider
            ->shouldReceive('user')
            ->andReturn($googleUser);

        Socialite::shouldReceive('driver')
            ->with('google')
            ->andReturn($provider);

        $this->get('/login/google/callback')
            ->assertRedirect();

        $user = User::query()
            ->where('email', 'google-user@example.com')
            ->firstOrFail();

        $this->assertNotNull($user->terms_accepted_at);
    }

    public function test_the_terms_and_privacy_pages_are_public(): void
    {
        $this->get('/terms')
            ->assertOk();

        $this->get('/privacy')
            ->assertOk();
    }
}
