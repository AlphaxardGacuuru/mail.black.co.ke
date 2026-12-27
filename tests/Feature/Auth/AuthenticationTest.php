<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered()
    {
        $response = $this->get(route('login'));

        $response->assertOk();
    }

    public function test_users_can_authenticate_using_the_login_screen()
    {
        $user = User::factory()->create(['password' => Hash::make('password')]);

        $this->postJson(route('login.store'), [
            'email' => $user->email,
            'password' => 'password',
            'device_name' => 'web',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Logged in');

        $this->assertCount(1, $user->tokens()->get());
    }

    public function test_users_with_two_factor_enabled_get_a_pending_token_instead_of_signing_in()
    {
        $user = User::factory()->create(['password' => Hash::make('password')]);
        $user->createTwoFactorAuth();
        $user->enableTwoFactorAuth();

        $response = $this->postJson(route('login.store'), [
            'email' => $user->email,
            'password' => 'password',
            'device_name' => 'web',
        ])
            ->assertOk()
            ->assertJsonPath('two_factor', true);

        $this->assertSame($user->id, Cache::get("2fa_pending:{$response->json('data')}"));
        $this->assertCount(0, $user->tokens()->get());
    }

    public function test_users_can_not_authenticate_with_invalid_password()
    {
        $user = User::factory()->create(['password' => Hash::make('password')]);

        $this->postJson(route('login.store'), [
            'email' => $user->email,
            'password' => 'wrong-password',
            'device_name' => 'web',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('password');

        $this->assertCount(0, $user->tokens()->get());
    }

    public function test_users_can_logout()
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('logout'));

        $this->assertGuest('web');
        $response->assertStatus(200);
        $response->assertJson(['message' => 'Logged Out']);
    }

    public function test_users_are_rate_limited()
    {
        $user = User::factory()->create();

        $attempt = fn () => $this->postJson(route('login.store'), [
            'email' => $user->email,
            'password' => 'wrong-password',
            'device_name' => 'web',
        ]);

        collect(range(1, 5))
            ->each(fn () => $attempt()->assertUnprocessable());

        $attempt()->assertTooManyRequests();
    }
}
