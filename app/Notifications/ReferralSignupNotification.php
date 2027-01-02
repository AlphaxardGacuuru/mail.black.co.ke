<?php

namespace App\Notifications;

use App\Models\User;
use App\Notifications\Concerns\RespectsNotificationPreferences;
use App\Notifications\Messages\WebPushMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Tells a referrer that someone joined through their referral link (or was
 * credited to them by an admin).
 */
class ReferralSignupNotification extends Notification implements ShouldQueue
{
    use Queueable, RespectsNotificationPreferences;

    public function __construct(protected User $newUser) {}

    /**
     * The config/notifications.php category, whose channels the user chooses.
     */
    protected function category(): string
    {
        return 'referral_signup';
    }

    protected function bodyLine(): string
    {
        return "🎉 {$this->newUser->name} just joined Black Mail using your referral link!";
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your referral just joined Black Mail!')
            ->greeting("Hello {$notifiable->name},")
            ->line($this->bodyLine())
            ->action('View Your Referrals', url('/settings/referrals'));
    }

    /**
     * @return array{url: string, from: string, message: string}
     */
    public function toArray(object $notifiable): array
    {
        return [
            'url' => '/settings/referrals',
            'from' => 'Black Mail',
            'message' => $this->bodyLine(),
        ];
    }

    public function toWebPush(object $notifiable, Notification $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title('Your referral just joined!')
            ->icon('/notification-icon-192x192.png')
            ->badge('/notification-badge-192x192.png')
            ->body($this->bodyLine())
            ->openAction('referrals', 'Invite More Friends', '/settings/referrals')
            ->turnOffAction($notifiable, $this->category())
            ->data(['url' => '/settings/referrals']);
    }
}
