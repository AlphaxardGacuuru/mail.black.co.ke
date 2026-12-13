import { useEffect, useState } from "react"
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

	const load = () => {
		setError(null)
		applyYourselfJobs()
			.then(setJobs)
			.catch((failure: Error) => setError(failure.message))
	}

	useEffect(load, [])

	return (
		<main className="stack">
			<header className="row">
				<h1>Apply yourself</h1>
				<button
					className="link"
					onClick={load}>
					Refresh
				</button>
			</header>

			{notice && <p className="notice">{notice}</p>}
			{error && <p className="error">{error}</p>}

			{jobs === null && !error && <p className="muted">Loading…</p>}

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
