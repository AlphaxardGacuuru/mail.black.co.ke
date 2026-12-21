import { useEffect, useState } from "react"
import { Button } from "@app/components/ui/button"
import { linkVariants } from "@app/components/ui/link-variants"
import ExternalLinkIcon from "@/components/ExternalLinkIcon"
import Link from "@/components/Link"
import { FORM_FILES, markSubmitted, readForm, saveAnswers } from "@/utils/api"
import {
	allowJobSites,
	currentTab,
	fillForm,
	findForm,
	type FoundForm,
	looksSubmitted,
} from "@/utils/page"
import type { FormField, JobApplication } from "@/utils/types"

type Phase = "idle" | "reading" | "filling" | "filled" | "submitting"

const EFFORT: Record<NonNullable<FormField["effort"]>, string> = {
	filled: "Filled",
	check: "Check this",
	needs_you: "Needs you",
	optional: "Optional",
}

// What an upload question shows when Black Mail has the file for it.
const ATTACHED: Record<string, string> = {
	cv: "Your CV is attached.",
	cover_letter: "Your cover letter is attached.",
}

function answersOf(application: JobApplication): Record<string, string> {
	return Object.fromEntries(
		(application.form?.fields ?? []).map((field) => [field.key, field.answer])
	)
}

export default function JobForm({
	application: initial,
	onBack,
	onSubmitted,
}: {
	application: JobApplication
	onBack: () => void
	onSubmitted: () => void
}) {
	const [application, setApplication] = useState(initial)
	const [answers, setAnswers] = useState(() => answersOf(initial))
	const [form, setForm] = useState<FoundForm | null>(null)
	const [phase, setPhase] = useState<Phase>("idle")
	const [error, setError] = useState<string | null>(null)
	const [problems, setProblems] = useState<string[]>([])
	const [thanked, setThanked] = useState(false)

	const fields = application.form?.fields ?? []
	const jobUrl = application.form?.url ?? application.posting.url
	const busy = phase === "reading" || phase === "filling" || phase === "submitting"
	const unanswered = fields.filter(
		(field) =>
			field.required &&
			field.type !== "file" &&
			!field.group &&
			!(answers[field.key] ?? "").trim()
	)

	// After filling, watch for the employer's thank-you page.
	useEffect(() => {
		if (phase !== "filled" || !form) {
			return
		}

		const timer = setInterval(async () => {
			if (await looksSubmitted(form.tabId)) {
				setThanked(true)
			}
		}, 3000)

		return () => clearInterval(timer)
	}, [phase, form])

	async function locateForm(): Promise<FoundForm> {
		const tab = await currentTab()
		const found = tab?.id ? await findForm(tab.id).catch(() => null) : null

		if (!found) {
			throw new Error(
				"No application form on this tab. Open the form (press the site's Apply button if it has one) and try again."
			)
		}

		return found
	}

	async function read() {
		if (!(await allowJobSites())) {
			setError("Allow the extension on job sites so it can read the form.")

			return
		}

		setPhase("reading")
		setError(null)
		setProblems([])

		try {
			const found = await locateForm()

			if (
				found.signIn &&
				found.fields.filter((field) => field.type !== "password").length <= 3
			) {
				throw new Error("Sign in on the site first, then read the form again.")
			}

			const updated = await readForm(application.id, found.url, found.fields)

			setApplication(updated)
			setAnswers(answersOf(updated))
			setForm(found)
		} catch (failure) {
			setError((failure as Error).message)
		} finally {
			setPhase("idle")
		}
	}

	async function fill() {
		if (!(await allowJobSites())) {
			setError("Allow the extension on job sites so it can fill in the form.")

			return
		}

		setPhase("filling")
		setError(null)
		setProblems([])
		setThanked(false)

		try {
			const found = await locateForm()
			const saved = await saveAnswers(
				application.id,
				Object.fromEntries(
					fields
						.filter((field) => field.type !== "file")
						.map((field) => [field.key, answers[field.key] ?? ""])
				)
			)
			const asked = new Set(
				fields
					.filter((field) => field.type === "file")
					.map((field) => answers[field.key])
			)
			const files = Object.fromEntries(
				await Promise.all(
					Object.entries(FORM_FILES)
						.filter(([upload]) => asked.has(upload))
						.map(
							async ([upload, download]) =>
								[upload, await download(application.id)] as const
						)
				)
			)

			setApplication(saved)
			setForm(found)
			setProblems(
				await fillForm(found, fields, answers, files)
			)
			setPhase("filled")
		} catch (failure) {
			setError((failure as Error).message)
			setPhase("idle")
		}
	}

	async function submitted() {
		setPhase("submitting")
		setError(null)

		try {
			await markSubmitted(application.id)
			onSubmitted()
		} catch (failure) {
			setError((failure as Error).message)
			setPhase(form ? "filled" : "idle")
		}
	}

	return (
		<main className="stack">
			<button
				className={linkVariants({
					variant: "outline",
					size: "sm",
					className: "self-start",
				})}
				onClick={onBack}>
				← All jobs
			</button>

			<header>
				<h1>{application.posting.title}</h1>
				<p className="muted">
					{[application.posting.company, application.posting.location]
						.filter(Boolean)
						.join(" · ")}
				</p>
			</header>

			{error && <p className="error">{error}</p>}

			<section className="step">
				<h2>1. Open the form</h2>
				<p className="muted">
					Sign in, or press the site's Apply button, if it asks you to.
				</p>
				{jobUrl && (
					<Link
						variant="outline"
						className="self-start"
						href={jobUrl}>
						Open the job
						<ExternalLinkIcon />
					</Link>
				)}
			</section>

			<section className="step">
				<h2>2. Read the form</h2>
				<p className="muted">
					With the form showing, Black Mail reads its questions and suggests
					your answers.
				</p>
				<Button
					variant={fields.length ? "secondary" : "default"}
					className="self-start"
					disabled={busy}
					onClick={read}>
					{phase === "reading"
						? "Reading…"
						: fields.length
							? "Read it again"
							: "Read this form"}
				</Button>
			</section>

			{fields.length > 0 && (
				<section className="step">
					<h2>3. Check your answers</h2>

					<div className="fields">
						{fields.map((field) => (
							<Answer
								key={field.key}
								field={field}
								value={answers[field.key] ?? ""}
								coverLetter={application.coverLetter}
								onChange={(value) =>
									setAnswers((current) => ({ ...current, [field.key]: value }))
								}
							/>
						))}
					</div>

					{unanswered.length > 0 && (
						<p className="warning">
							{unanswered.length === 1
								? "1 required question is still empty."
								: `${unanswered.length} required questions are still empty.`}{" "}
							Fill them in here, or on the page after filling.
						</p>
					)}

					<Button
						className="self-start"
						disabled={busy}
						onClick={fill}>
						{phase === "filling" ? "Filling in…" : "Fill in the form"}
					</Button>
				</section>
			)}

			{phase === "filled" && (
				<section className="step">
					<h2>4. Submit on the site</h2>
					<p>
						Check everything on the page, then press the site's Submit button
						yourself.
					</p>
					{problems.length > 0 && (
						<div className="warning">
							<p>Fill these in on the page:</p>
							<ul>
								{problems.map((problem) => (
									<li key={problem}>{problem}</li>
								))}
							</ul>
						</div>
					)}
				</section>
			)}

			{thanked && (
				<p className="notice">
					This looks like the employer's thank-you page.
				</p>
			)}

			<Button
				variant={thanked ? "default" : "secondary"}
				className="self-start"
				disabled={busy}
				onClick={submitted}>
				{phase === "submitting" ? "Saving…" : "I've submitted it"}
			</Button>
		</main>
	)
}

function Answer({
	field,
	value,
	coverLetter,
	onChange,
}: {
	field: FormField
	value: string
	coverLetter: string | null
	onChange: (value: string) => void
}) {
	const id = `answer-${field.key}`

	return (
		<div className="field">
			<label htmlFor={id}>
				{field.group ? `${field.group}: ` : ""}
				{field.label || "Unlabelled question"}
				{field.required && " *"}
				{field.effort && (
					<span className={`effort effort-${field.effort}`}>
						{EFFORT[field.effort]}
					</span>
				)}
			</label>

			{field.type === "file" ? (
				<>
					<p
						id={id}
						className="muted">
						{ATTACHED[value] ?? field.note ?? "Add this on the page."}
					</p>
					{value === "cover_letter" && coverLetter && (
						<details className="letter">
							<summary>Read the letter</summary>
							<p>{coverLetter}</p>
						</details>
					)}
				</>
			) : field.options.length > 0 ? (
				<>
					{/* Answer Start */}
					<select
						id={id}
						value={value}
						onChange={(event) => onChange(event.target.value)}>
						<option value="">Choose…</option>
						{field.options.map((option) => (
							<option
								key={option}
								value={option}>
								{option}
							</option>
						))}
					</select>
					{/* Answer End */}
				</>
			) : field.type === "textarea" ? (
				<>
					{/* Answer Start */}
					<textarea
						id={id}
						rows={5}
						value={value}
						onChange={(event) => onChange(event.target.value)}
					/>
					{/* Answer End */}
				</>
			) : (
				<>
					{/* Answer Start */}
					<input
						id={id}
						value={value}
						onChange={(event) => onChange(event.target.value)}
					/>
					{/* Answer End */}
				</>
			)}

			{field.note && field.type !== "file" && (
				<p className="note">{field.note}</p>
			)}
		</div>
	)
}
