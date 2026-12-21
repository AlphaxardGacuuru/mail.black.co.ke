/** A question on the form, as JobApplicationResource gives it. */
export type FormField = {
	key: string
	type: string
	label: string
	required: boolean
	options: string[]
	group: string | null
	answer: string
	effort: "filled" | "check" | "needs_you" | "optional" | null
	note: string | null
	edited: boolean
}

/** A question as the page reader (resources/browser/fields.mjs) finds it. */
export type ReadField = {
	key: string
	type: string
	label: string
	required: boolean
	options: string[]
	group?: string
	accept?: string
	maxLength?: number
}

export type FormStatus =
	| "preparing"
	| "ready"
	| "blocked"
	| "failed"
	| "submitting"
	| "submitted"
	| "submit_failed"

export type JobApplication = {
	id: number
	status: string
	matchScore: number | null
	appliedAt: string | null
	coverLetter: string | null
	form: {
		status: FormStatus
		error: string | null
		url: string | null
		fields: FormField[]
	} | null
	posting: {
		title: string | null
		company: string | null
		location: string | null
		url: string | null
	}
}
