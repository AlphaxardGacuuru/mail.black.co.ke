import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query"
import Axios from "@/lib/axios"
import type { MailgunAccount } from "@/types"

export type AdminDashboardData = {
	totals: {
		mailsSent: number
		mailsDelivered: number
		mailsFailed: number
		mailsBounced: number
		mailsQueued: number
		mailsReceived: number
		totalUsers: number
		totalWebhookEvents: number
		webhookEventsLast24h: number
	}
	statusBreakdown: { status: string; count: number }[]
	dailyVolume: { date: string; sent: number; failed: number }[]
	recentFailures: {
		id: string
		subject: string | null
		to: string
		status: string
		errorMessage: string | null
		createdAt: string
	}[]
	activeUsers: ActiveUserCounts
}

/** Users who used the app in the last day, week and month. */
export type ActiveUserCounts = {
	day: number
	week: number
	month: number
}

export function useAdminDashboard() {
	return useQuery({
		queryKey: ["admin", "dashboard"],
		queryFn: () =>
			Axios.get<{ data: AdminDashboardData }>("api/admin/dashboard").then(
				(res) => res.data.data
			),
	})
}

export type AdminUser = {
	id: string
	name: string
	email: string
	phone: string | null
	gender: "male" | "female" | "other" | null
	avatar: string | null
	verified: boolean
	mailgunAccounts: MailgunAccount[]
	/** How many people signed up with this user's referral link. */
	referralsCount: number
	/** Who this user is credited to as a referral, if anyone. */
	referredBy: { id: string; name: string } | null
	/** Set once the user has really installed the app. */
	settings: { pwaInstalledAt?: string } | null
	/** How many devices this user gets push notifications on. */
	pushSubscriptionsCount: number
	/** The notification categories that arrive by email, by label. */
	emailNotifications: string[]
	createdAt: string
}

type AdminUsersResponse = {
	data: AdminUser[]
	meta: { current_page: number; last_page: number; total: number }
}

export function useAdminUsers(
	search: string,
	page = 1,
	perPage = 20,
	enabled = true
) {
	return useQuery({
		enabled,
		queryKey: ["admin", "users", search, page, perPage],
		queryFn: () =>
			Axios.get<AdminUsersResponse>("api/admin/users", {
				params: { name: search || undefined, page, per_page: perPage },
			}).then((res) => res.data),
		placeholderData: keepPreviousData,
	})
}

export function useToggleUserVerified() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: ({ userId, verified }: { userId: string; verified: boolean }) =>
			Axios.patch<{ message: string }>(`api/admin/users/${userId}/verify`, {
				verified,
			}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin", "users"] })
		},
	})
}

/**
 * Deletes someone's account and everything in it (their AI usage is kept).
 */
export function useDeleteUser() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (userId: string) =>
			Axios.delete<{ message: string }>(`api/admin/users/${userId}`).then(
				(res) => res.data
			),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin"] })
		},
	})
}

/**
 * Credits a user to a referrer by hand, for someone who signed up without
 * a referral link. Can't be changed once set.
 */
export function useAttachReferrer() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: ({ userId, referrerId }: { userId: string; referrerId: string }) =>
			Axios.post(`api/admin/users/${userId}/referrer`, { referrerId }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin"] })
		},
	})
}

/**
 * Removes anyone's mailbox, here and on Mailgun.
 */
export function useRemoveMailbox() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (accountId: string) =>
			Axios.delete<{ message: string }>(
				`api/admin/mailgun-accounts/${accountId}`
			).then((res) => res.data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin", "users"] })
		},
	})
}

export type AdminWebhookEvent = {
	id: string
	providerEventId: string
	event: string
	status: string | null
	mailMessageId: string | null
	mailMessageSubject: string | null
	occurredAt: string | null
	createdAt: string
	payload: Record<string, unknown>
}

export type AdminWebhookFilters = {
	q?: string
	event?: string
	status?: string
	from?: string
	to?: string
	page?: number
	perPage?: number
}

type Paginated<T> = {
	data: T[]
	meta: {
		current_page: number
		last_page: number
		total: number
	}
}

export function useAdminWebhooks(filters: AdminWebhookFilters) {
	return useQuery({
		queryKey: ["admin", "webhooks", filters],
		queryFn: () =>
			Axios.get<Paginated<AdminWebhookEvent>>("api/admin/webhooks", {
				params: {
					...(filters.q ? { q: filters.q } : {}),
					...(filters.event ? { event: filters.event } : {}),
					...(filters.status ? { status: filters.status } : {}),
					...(filters.from ? { from: filters.from } : {}),
					...(filters.to ? { to: filters.to } : {}),
					page: filters.page ?? 1,
					perPage: filters.perPage ?? 20,
				},
			}).then((res) => res.data),
		placeholderData: keepPreviousData,
	})
}

export type AdminAiUsageTotals = {
	requests: number
	replySuggestions: number
	inputTokens: number
	outputTokens: number
	costMicros: number
}

/**
 * What one feature cost in the month. An item is the thing it was used on
 * (a CV revamped, an application drafted), which can take several requests,
 * so costPerItemMicros is what one costs in practice.
 */
export type AdminAiUsageFeature = {
	feature: string
	requests: number
	users: number
	items: number
	// Google searches that grounded an answer, billed on top of tokens.
	searches: number
	costMicros: number
	costPerRequestMicros: number
	costPerItemMicros: number
}

/** One user's AI usage for the month; userId is null for system-wide requests. */
export type AdminAiUsageUser = AdminAiUsageTotals & {
	userId: string | null
	name: string
	email: string | null
	features: AdminAiUsageFeature[]
}

export type AdminAiUsageReport = {
	month: string
	users: AdminAiUsageUser[]
	features: AdminAiUsageFeature[]
	totals: AdminAiUsageTotals
}

export function useAdminAiUsage(month: string) {
	return useQuery({
		queryKey: ["admin", "ai-usage", month],
		queryFn: () =>
			Axios.get<AdminAiUsageReport>("api/admin/ai-usage", {
				params: { month },
			}).then((res) => res.data),
		placeholderData: keepPreviousData,
	})
}

export type UserLoginMethod = "google" | "password"

export type AdminUserLogin = {
	id: string
	method: UserLoginMethod
	ipAddress: string | null
	userAgent: string | null
	createdAt: string
	user: {
		id: string
		name: string
		email: string
		avatar: string | null
		lastActiveAt: string | null
	}
}

type AdminUserLoginsResponse = {
	data: AdminUserLogin[]
	meta: {
		current_page: number
		last_page: number
		total: number
		activeUsers: ActiveUserCounts
		/** Sign-ins and distinct users signing in per day, oldest first. */
		daily: { date: string; logins: number; users: number }[]
	}
}

/** Sign-ins, newest first, searchable by name or email. */
export function useAdminUserLogins(search: string, page = 1, perPage = 20) {
	return useQuery({
		queryKey: ["admin", "user-logins", search, page, perPage],
		queryFn: () =>
			Axios.get<AdminUserLoginsResponse>("api/admin/user-logins", {
				params: { search: search || undefined, page, per_page: perPage },
			}).then((res) => res.data),
		placeholderData: keepPreviousData,
	})
}

export type AdminReferral = {
	id: string
	referrerName: string | null
	referredName: string | null
	createdAt: string
}

export type AdminReferralLeaderboardEntry = {
	userId: string
	name: string
	avatar: string | null
	referralsCount: number
}

type AdminReferralsSummary = {
	totalReferrals: number
	totalReferrers: number
	leaderboard: AdminReferralLeaderboardEntry[]
}

/** Referral totals and the top referrers. */
export function useAdminReferrals() {
	return useQuery({
		queryKey: ["admin", "referrals"],
		queryFn: () =>
			Axios.get<{ data: AdminReferralsSummary }>("api/admin/referrals").then(
				(res) => res.data.data
			),
	})
}

/** Every referral, newest first, searchable by either side's name or email. */
export function useAdminRecentReferrals(
	page: number,
	perPage: number,
	search: { referrer: string; referred: string }
) {
	return useQuery({
		queryKey: ["admin", "referrals", "recent", page, perPage, search],
		queryFn: () =>
			Axios.get<Paginated<AdminReferral>>("api/admin/referrals/recent", {
				params: {
					referrer: search.referrer || undefined,
					referred: search.referred || undefined,
					page,
					per_page: perPage,
				},
			}).then((res) => res.data),
		placeholderData: keepPreviousData,
	})
}
