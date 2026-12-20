import { APP_URL } from "./app"
import { token } from "./connection"
import type { JobApplication, ReadField } from "./types"

export class ApiError extends Error {
	constructor(
		message: string,
		public status: number
	) {
		super(message)
	}
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
	const response = await fetch(`${APP_URL}/api/${path}`, {
		...init,
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			Authorization: `Bearer ${await token.getValue()}`,
			...init.headers,
		},
	})

	if (response.status === 401) {
		// Disconnected in settings, or signed out everywhere.
		await token.setValue(null)
	}

	if (!response.ok) {
		const body = await response.json().catch(() => ({}))
		const firstError = Object.values(body.errors ?? {})
			.flat()
			.at(0) as string | undefined

		throw new ApiError(
			firstError ?? body.message ?? "Black Mail couldn't be reached.",
			response.status
		)
	}

	return response
}

async function json<T>(path: string, init: RequestInit = {}): Promise<T> {
	return (await request(path, init)).json()
}

/** The jobs to apply to on the employer's site, not yet applied to. */
export async function applyYourselfJobs(): Promise<JobApplication[]> {
	const { data } = await json<{ data: JobApplication[] }>(
		"job-applications?tab=manual"
	)

	return data.filter((application) => !application.appliedAt)
}

/** The form's questions, sent for Black Mail to suggest answers. */
export async function readForm(
	id: number,
	url: string,
	fields: ReadField[]
): Promise<JobApplication> {
	const { data } = await json<{ data: JobApplication }>(
		`job-applications/${id}/form/read`,
		{ method: "POST", body: JSON.stringify({ url, fields }) }
	)

	return data
}

export async function saveAnswers(
	id: number,
	answers: Record<string, string>
): Promise<JobApplication> {
	const { data } = await json<{ data: JobApplication }>(
		`job-applications/${id}/form`,
		{ method: "PATCH", body: JSON.stringify({ answers }) }
	)

	return data
}

export async function markSubmitted(id: number): Promise<void> {
	await request(`job-applications/${id}/form/submitted`, { method: "POST" })
}

export type FormFile = { name: string; type: string; base64: string }

/**
 * A file to upload, as text that can be handed to the page (only plain
 * data crosses into it).
 */
async function download(path: string, fallbackName: string): Promise<FormFile> {
	const response = await request(path, { headers: { Accept: "*/*" } })
	const blob = await response.blob()
	const name =
		/filename="?([^";]+)"?/.exec(
			response.headers.get("Content-Disposition") ?? ""
		)?.[1] ?? fallbackName
	const bytes = new Uint8Array(await blob.arrayBuffer())

	return {
		name,
		type: blob.type || "application/pdf",
		base64: btoa(
			Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")
		),
	}
}

/** The uploads Black Mail can give a form, by the answer that asks for them. */
export const FORM_FILES: Record<string, (id: number) => Promise<FormFile>> = {
	cv: (id) => download(`job-applications/${id}/form/cv`, "CV.pdf"),
	cover_letter: (id) =>
		download(`job-applications/${id}/form/cover-letter`, "Cover Letter.pdf"),
}
