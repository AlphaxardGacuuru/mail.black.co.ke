<?php

namespace App\Listeners;

use App\Events\ReferralAttachedEvent;
use App\Notifications\ReferralSignupNotification;

class ReferralAttachedListener
{
    /**
     * Tell the referrer they've been credited, with the same notification a
     * signup through their referral link sends.
     */
    public function handle(ReferralAttachedEvent $event): void
    {
        $referred = $event->referral->referred;

        if ($referred) {
            $event
                ->referral
                ->referrer
                ?->notify(new ReferralSignupNotification($referred));
        }
    }
}
