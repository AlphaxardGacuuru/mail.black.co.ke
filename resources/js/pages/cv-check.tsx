import { useState } from "react"
import type { FormEvent } from "react"
import {
	AlertTriangle,
	ArrowRight,
	CheckCircle2,
	FileSearch,
	LoaderCircle,
	ShieldCheck,
	Target,
	Wrench,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import AppLogo from "@/components/app-logo"
import LegalLinks from "@/components/legal/legal-links"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"
import { Input } from "@/components/ui/input"
import { Link } from "@/components/ui/link"
import { Head } from "@/lib/spa"
import { cn } from "@/lib/utils"
import { useCvCheck } from "@/queries/cv-check"
import type { CvCheckReport } from "@/queries/cv-check"
import { errorMessage } from "@/queries/job-search"

export const isPublic = true

const JOB_AD_MAX = 8000

export default function CvCheck() {
	const check = useCvCheck()
	const [cv, setCv] = useState<File | null>(null)
	const [jobAd, setJobAd] = useState("")

	function submit(event: FormEvent): void {
		event.preventDefault()

		if (cv) {
			check.mutate({ cv, jobAd })
		}
	}

	return (
		<>
			<Head title="Free CV Check | Black Mail" />

			<div className="mx-auto w-full max-w-3xl space-y-8">
				<header className="flex items-center justify-between gap-4">
					<Link
						href="/"
						variant="unstyled"
						size="none">
						<AppLogo className="h-14 w-auto" />
					</Link>
					<Link
						href="/register"
						variant="outline"
						className="text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground"
						size="sm">
						Sign up
					</Link>
				</header>

				<div className="space-y-3">
					<p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.28em] text-primary">
						<FileSearch className="size-4" />
						Free CV check
					</p>
					<h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
						Will your CV get you the interview?
					</h1>
					<p className="text-lg leading-8 text-muted-foreground">
						Upload your CV and paste the job ad. In under a minute you get a
						score, what the employer is looking for that your CV doesn't show,
						and exactly what to fix. No sign-up, and your CV isn't saved.
					</p>
				</div>

				{check.data ? (
					<Report
						report={check.data}
						onAgain={() => check.reset()}
					/>
				) : (
					<GlassCard className="p-6 sm:p-8">
						<form
							onSubmit={submit}
							className="space-y-5">
							{/* CV Start */}
							<Input
								type="file"
								label="Your CV (PDF)"
								accept="application/pdf,.pdf"
								required
								onChange={(event) => setCv(event.target.files?.[0] ?? null)}
							/>
							{/* CV End */}

							{/* Job Ad Start */}
							<div className="space-y-1.5">
								<label
									htmlFor="job-ad"
									className="block px-1 font-nunito text-sm font-light">
									The job ad (optional: paste it for a match score)
								</label>
								<textarea
									id="job-ad"
									value={jobAd}
									rows={8}
									maxLength={JOB_AD_MAX}
									onChange={(event) => setJobAd(event.target.value)}
									className="w-full rounded-lg border border-neutral-300 bg-transparent p-4 font-nunito text-sm font-light focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-400/20 dark:border-white/20"
								/>
								<p className="px-1 text-xs text-muted-foreground">
									Without a job ad, your CV is reviewed on its own.
								</p>
							</div>
							{/* Job Ad End */}

							{check.isError && (
								<p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
									{errorMessage(check.error, "Your CV couldn't be checked. Try again.")}
								</p>
							)}

							<Button
								size="lg"
								className="w-full sm:w-auto"
								disabled={!cv || check.isPending}>
								{check.isPending ? (
									<>
										<LoaderCircle className="size-4 animate-spin" />
										Reading your CV…
									</>
								) : (
									"Check my CV"
								)}
							</Button>
						</form>
					</GlassCard>
				)}

				<footer className="pt-4">
					<LegalLinks />
				</footer>
			</div>
		</>
	)
}

function Report({
	report,
	onAgain,
}: {
	report: CvCheckReport
	onAgain: () => void
}) {
	const band =
		report.score >= 75
			? { label: "Strong", className: "text-primary border-primary" }
			: report.score >= 50
				? { label: "Getting there", className: "text-amber-500 border-amber-500" }
				: { label: "Needs work", className: "text-destructive border-destructive" }

	return (
		<div className="space-y-6">
			<GlassCard className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
				<div
					className={cn(
						"flex size-28 shrink-0 flex-col items-center justify-center rounded-full border-4",
						band.className
					)}>
					<span className="text-4xl font-semibold">{report.score}</span>
					<span className="text-xs">/ 100</span>
				</div>
				<div className="space-y-2">
					<p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
						{band.label} · {report.againstJob ? "Match for this job" : "CV on its own"}
					</p>
					<p className="text-lg leading-8">{report.verdict}</p>
				</div>
			</GlassCard>

			<ReportList
				icon={Wrench}
				title="Fix these first"
				items={report.fixes}
			/>
			<ReportList
				icon={Target}
				title={report.againstJob ? "What the job asks for that your CV doesn't show" : "Weak spots"}
				items={report.gaps}
			/>
			<ReportList
				icon={AlertTriangle}
				title="What stops hiring software reading your CV"
				items={report.atsIssues}
			/>
			<ReportList
				icon={CheckCircle2}
				title="What's working"
				items={report.strengths}
			/>

			<GlassCard className="space-y-4 border-primary/30 bg-primary/5 p-6 sm:p-8">
				<p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.2em] text-primary">
					<ShieldCheck className="size-4" />
					Let Black Mail do it
				</p>
				<h2 className="text-2xl font-semibold tracking-tight">
					Fixed CV. Cover letters written. Applications sent.
				</h2>
				<p className="leading-7 text-muted-foreground">
					Sign up and Black Mail revamps your CV, finds jobs that fit you every
					day, writes a cover letter for each and applies from your own
					address. You approve every application, or let it run on autopilot.
				</p>
				<div className="flex flex-wrap gap-3">
					<Link
						href="/register"
						variant="outline"
						className="text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground"
						size="lg">
						Start applying
						<ArrowRight className="size-4" />
					</Link>
					<Button
						type="button"
						variant="secondary"
						size="lg"
						onClick={onAgain}>
						Check another CV
					</Button>
				</div>
			</GlassCard>
		</div>
	)
}

function ReportList({
	icon: Icon,
	title,
	items,
}: {
	icon: LucideIcon
	title: string
	items: string[]
}) {
	if (items.length === 0) {
		return null
	}

	return (
		<GlassCard className="p-6">
			<h2 className="flex items-center gap-2 text-lg font-semibold">
				<Icon className="size-5 text-primary" />
				{title}
			</h2>
			<ul className="mt-4 space-y-3">
				{items.map((item) => (
					<li
						key={item}
						className="flex gap-3 text-sm leading-6">
						<span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
						{item}
					</li>
				))}
			</ul>
		</GlassCard>
	)
}
