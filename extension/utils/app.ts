/**
 * The Black Mail app the extension works with: the live site, or the one
 * running under Sail for development builds (`npm run dev`,
 * `npm run build:local`).
 */
export function appUrl(mode: string): string {
	return mode === "production"
		? "https://mail.black.co.ke"
		: "http://localhost:8160"
}

export const APP_URL = appUrl(import.meta.env.MODE)
