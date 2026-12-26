<?php

namespace App\Http\Resources;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  Request  $request
     * @return array|Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        $userRoles = [
            "userId" => $this->id,
            "roles" => $this->roles,
        ];

        $userRoleNames = [
            "userId" => $this->id,
            "roleNames" => $this->getRoleNames(),
        ];

        return [
            "id" => $this->id,
            "name" => $this->name,
            "email" => $this->email,
            "mailgunConfigured" => $this->hasMailgunCredentials(),
            "mailgunDomains" => MailgunDomainResource::collection(
                $this->mailgunDomains()->get()
            )->resolve(),
            "mailgunAccounts" => MailgunAccountResource::collection(
                $this->mailgunAccounts()->get()
            )->resolve(),
            // Signing in without a domain or job search opens the setup wizard.
            "jobSearchOn" => (bool) $this->jobSeekerProfile?->auto_apply,
            "phone" => $this->phone,
            "gender" => $this->gender,
            "avatar" => $this->avatar,
            "verified" => (bool) $this->verified,
            "accountType" => $this->account_type,
            "emailVerifiedAt" => $this->email_verified_at,
            "settings" => $this->settings,
            "roles" => [$userRoles],
            "roleNames" => [$userRoleNames],
            "permissions" => $this->getAllPermissions()->pluck('name')->unique()->values(),
            "twoFactorEnabled" => $this->hasTwoFactorEnabled(),
            // Confirms deleting the account with their email, not a password.
            "signsInWithGoogle" => filled($this->google_id),
            "can_view_ai_usage" => Gate::forUser($this->resource)
                ->allows('viewAiUsage'),
            "referralsCount" => $this->referrals_made_count ?? $this
                ->referralsMade()
                ->count(),
            "pushSubscriptionsCount" => $this->push_subscriptions_count ?? $this
                ->pushSubscriptions()
                ->count(),
            // Only on the admin users list: the categories that arrive by email.
            "emailNotifications" => $this->when($request->routeIs('admin.users.index'), function () {
                return collect($this->notificationPreferences())
                    ->filter(fn (array $channels) => $channels['email'])
                    ->keys()
                    ->map(fn (string $category) => config("notifications.categories.{$category}.label"))
                    ->values();
            }),
            // Only on the admin users list, which loads it.
            "referredBy" => $this->whenLoaded('referral', fn () => $this->referral?->referrer
                ? ['id' => $this->referral->referrer->id, 'name' => $this->referral->referrer->name]
                : null),
            "createdAt" => $this->created_at,
        ];
    }
}
