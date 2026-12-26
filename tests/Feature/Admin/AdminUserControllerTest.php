<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserControllerTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['email' => config('admin.email')]);
    }

    public function test_recording_an_install_saves_the_time_on_the_user(): void
    {
        $user = User::factory()->create(['settings' => ['theme' => 'dark']]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/pwa-installed')
            ->assertOk()
            ->assertJsonPath('message', 'App Installed')
            ->assertJsonPath('data.settings.theme', 'dark');

        $this->assertNotEmpty($user->fresh()->settings->pwaInstalledAt ?? null);
        // Other settings are kept.
        $this->assertSame('dark', $user->fresh()->settings->theme);
    }

    public function test_recording_an_install_needs_a_signed_in_user(): void
    {
        $this->postJson('/api/pwa-installed')
            ->assertUnauthorized();
    }

    public function test_the_listing_reports_install_state_and_notifications(): void
    {
        $installed = User::factory()->create([
            'settings' => ['pwaInstalledAt' => '2026-01-01T00:00:00Z'],
            'notification_preferences' => ['referral_signup' => ['email' => false]],
        ]);
        $installed->updatePushSubscription('https://push.example.com/a', 'key', 'token');

        $notInstalled = User::factory()->create();

        $users = $this->actingAs($this->admin(), 'sanctum')
            ->getJson('/api/admin/users?per_page=50')
            ->assertOk()
            ->collect('data')
            ->keyBy('id');

        $this->assertSame('2026-01-01T00:00:00Z', $users[$installed->id]['settings']['pwaInstalledAt']);
        $this->assertSame(1, $users[$installed->id]['pushSubscriptionsCount']);
        $this->assertContains('Mail not delivered', $users[$installed->id]['emailNotifications']);
        $this->assertNotContains('Friend joined', $users[$installed->id]['emailNotifications']);

        $this->assertEmpty($users[$notInstalled->id]['settings']['pwaInstalledAt'] ?? null);
        $this->assertSame(0, $users[$notInstalled->id]['pushSubscriptionsCount']);
        $this->assertContains('Friend joined', $users[$notInstalled->id]['emailNotifications']);
    }

    public function test_a_recorded_install_shows_in_the_admin_listing(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/pwa-installed')
            ->assertOk();

        $users = $this->actingAs($this->admin(), 'sanctum')
            ->getJson('/api/admin/users?per_page=50')
            ->collect('data')
            ->keyBy('id');

        $this->assertNotEmpty($users[$user->id]['settings']['pwaInstalledAt']);
    }
}
