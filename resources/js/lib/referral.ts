const STORAGE_KEY = "referralCode"

/**
 * A shared link ("?ref=<userId>") can land on any page and the visitor might
 * browse a bit before signing up, so app.tsx captures the code on every load
 * and it's held in localStorage until a sign-up consumes it.
 */
export function captureReferralCode(): void {
	const code = new URLSearchParams(window.location.search).get("ref")

	if (code) {
		window.localStorage.setItem(STORAGE_KEY, code)
	}
}

export function storedReferralCode(): string | null {
	return window.localStorage.getItem(STORAGE_KEY)
}

export function clearReferralCode(): void {
	window.localStorage.removeItem(STORAGE_KEY)
}

/**
 * The Google sign-in URL carrying the stored referral code, which the
 * server keeps in a short-lived cookie across the OAuth round trip.
 */
export function withReferralCode(googleLoginUrl: string): string {
	const code = storedReferralCode()

	return code ? `${googleLoginUrl}?ref=${encodeURIComponent(code)}` : googleLoginUrl
}
