import { useEffect, useState } from "react"
import { linkVariants } from "@app/components/ui/link-variants"
import { applyYourselfJobs } from "@/utils/api"
import type { JobApplication } from "@/utils/types"

export default function JobList({
	notice,
	onOpen,
}: {
	notice: string | null
	onOpen: (application: JobApplication) => void
}) {
	const [jobs, setJobs] = useState<JobApplication[] | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(false)

	const load = () => {
		setError(null)
		setLoading(true)
		applyYourselfJobs()
			.then(setJobs)
			.catch((failure: Error) => setError(failure.message))
			.finally(() => setLoading(false))
	}

	useEffect(load, [])

	return (
		<main className="stack">
			<header className="row">
				<h1>Apply yourself</h1>
				<button
					className={linkVariants({
						variant: "muted",
						size: "none",
						className: "font-normal",
					})}
					disabled={loading}
					onClick={load}>
					{loading && (
						<span
							className="spinner"
							aria-hidden="true"
						/>
					)}
					{loading ? "Refreshing…" : "Refresh"}
				</button>
			</header>

			{notice && <p className="notice">{notice}</p>}
			{error && <p className="error">{error}</p>}

			{jobs === null && !error && (
				<div
					className="loading"
					role="status">
					<span
						className="spinner large"
						aria-hidden="true"
					/>
					<span className="muted">Loading your jobs…</span>
				</div>
			)}

			{jobs?.length === 0 && (
				<p className="muted">
					No jobs to apply to on employers' sites right now. Matches without
					an email address to apply to show up here.
				</p>
			)}

			<ul className="jobs">
				{jobs?.map((job) => (
					<li key={job.id}>
						<button onClick={() => onOpen(job)}>
							<strong>{job.posting.title}</strong>
							<span className="muted">
								{[job.posting.company, job.posting.location]
									.filter(Boolean)
									.join(" · ")}
							</span>
							{job.form?.fields.length ? (
								<span className="badge">Answers ready</span>
							) : null}
						</button>
					</li>
				))}
			</ul>
		</main>
	)
}
