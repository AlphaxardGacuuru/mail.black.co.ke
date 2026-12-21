import { useEffect, useState } from "react"
import type { FC } from "react"
import AppLogo from "@/components/app-logo"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { GlassCard, GlassInner } from "@/components/ui/glass-card"
import { Link } from "@/components/ui/link"
import MailStatusIcon from "@/components/mail/MailStatusIcon"
import type { MailMessageStatus } from "@/types/mail"
import {
	ArrowRight,
	BellRing,
	Briefcase,
	CheckCircle2,
	FileSearch,
	FileText,
	Inbox,
	MessageCircle,
	Newspaper,
	Send,
	Share2,
	Sparkles,
	Upload,
	Wallet,
} from "lucide-react"
import { ScrollToTopButton } from "@/components/scroll-to-top-button"
import LegalLinks from "@/components/legal/legal-links"

type WelcomeProps = {
	canRegister?: boolean
}

const heroSteps = [
	{ icon: Upload, label: "Upload your CV", description: "once, as a PDF" },
	{ icon: CheckCircle2, label: "Approve matches", description: "or turn on autopilot" },
	{ icon: Inbox, label: "Get replies", description: "straight to your inbox" },
]

// A made-up day of matches for the hero card.
const mockMatches = [
	{ title: "Senior Accountant", company: "Acme Ltd", score: 92, status: "Employer replied" },
	{ title: "Finance Analyst", company: "Savanna Bank", score: 87, status: "Applied today" },
	{ title: "Audit Associate", company: "Kilele & Co", score: 81, status: "Cover letter ready" },
]

const howItWorks = [
	{
		icon: Upload,
		title: "Tell us what you're after",
		description:
			"Upload your CV and say which roles you want and where. No email address to apply from? You get a free one on mail.black.co.ke.",
	},
	{
		icon: Briefcase,
		title: "Matches arrive every day",
		description:
			"New postings from job boards and companies' own career pages are scored against your CV every night. Only strong fits make your list.",
	},
	{
		icon: Sparkles,
		title: "Every application written for the job",
		description:
			"Each match gets its own cover letter, with your CV revamped by AI and, if you like, tailored to the role. Approve each one, or let autopilot send them within a daily limit you set.",
	},
	{
		icon: BellRing,
		title: "Replies come straight to you",
		description:
			"Applications go out from your own address, so employers reply to your Black Mail inbox, and you get a notification the moment they do.",
	},
]

// Screenshots from a demo account, in public/img/landing, each in a light and
// a dark version.
const jobShowcase = [
	{
		eyebrow: "Matched for you",
		title: "Every match arrives with its cover letter written",
		description:
			"Each job is scored against your CV, with the reason it fits and a cover letter ready to approve, edit or skip.",
		image: "jobs-review",
		width: 1600,
		height: 1025,
		alt: "The Jobs page in Black Mail: a Senior Accountant role matched at 92%, with the reason it fits and a drafted cover letter ready to approve and send.",
		// Shown in front of the desktop screenshot, in a phone frame.
		phone: {
			image: "jobs-phone",
			width: 600,
			height: 1299,
			alt: "The same match on the Black Mail phone app, with the Review, Queued, Sent and Self Apply tabs along the bottom.",
		},
	},
	{
		eyebrow: "Browser extension",
		title: "Apply on any company's own site",
		description:
			"Some employers only take applications through a form on their site. The extension reads the form in your browser, fills in your answers and attaches your CV and cover letter. You check it and press Submit.",
		image: "extension",
		width: 1600,
		height: 1033,
		alt: "An employer's application form filled in by the Black Mail extension, with its side panel marking each answer as filled, to check, or needing you.",
	},
]

const cvCheckPoints = [
	"A score for how well your CV fits the job",
	"What the job asks for that your CV doesn't show",
	"What stops hiring software reading your CV",
	"Exactly what to fix first",
]

const alsoIncluded = [
	{
		icon: Inbox,
		eyebrow: "Mail",
		title: "A full email client",
		description:
			"A threaded inbox with AI-suggested replies and a status tick on every message you send, on our address or your own domain.",
	},
	{
		icon: MessageCircle,
		eyebrow: "Chats",
		title: "Real-time chats",
		description:
			"Message anyone on Black, with read ticks, attachments and live location.",
	},
	{
		icon: Newspaper,
		eyebrow: "Stories",
		title: "Career news, daily",
		description:
			"Short stories on the news that matters to your field, at the top of your chats.",
	},
]

const extras = [
	{ icon: Share2, text: "Install it as an app, then share job posts from WhatsApp straight into it." },
	{ icon: Wallet, text: "See what a job is likely to pay before you apply." },
	{ icon: FileText, text: "Download your revamped CV as a PDF or Word file." },
]

const receiptStages: { status: MailMessageStatus; label: string; description: string }[] = [
	{ status: "queued", label: "Queued", description: "Waiting to send." },
	{ status: "sent", label: "Sent", description: "Left your outbox." },
	{ status: "delivered", label: "Delivered", description: "Reached their inbox." },
	{ status: "opened", label: "Opened", description: "They've read it." },
	{ status: "clicked", label: "Clicked", description: "They followed a link in it." },
]

const faqs = [
	{
		question: "Does it send applications without asking me?",
		answer:
			"Only if you turn on autopilot. Otherwise every application waits for you to approve it, and you can edit the cover letter first.",
	},
	{
		question: "Where do the jobs come from?",
		answer:
			"Job boards and companies' own career pages, checked every day. You can also share any job post into the app, from WhatsApp or anywhere else.",
	},
	{
		question: "What about jobs that need an online form?",
		answer:
			"They're listed under Self Apply. The browser extension fills in the employer's form for you, and you press Submit.",
	},
	{
		question: "Which email address do applications come from?",
		answer:
			"Your own Black Mail address, so replies come back to your inbox and nowhere else.",
	},
	{
		question: "Is my CV safe?",
		answer:
			"It's stored privately and only sent to the employers you apply to.",
	},
]

const Welcome: FC<WelcomeProps> = () => {
	const magnifyHoverClass =
		"transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.08]"

	const [isCoarsePointer, setIsCoarsePointer] = useState(false)
	const [cursor, setCursor] = useState({
		x: 0,
		y: 0,
		visible: false,
	})

	useEffect(() => {
		const media = window.matchMedia("(pointer: coarse)")

		const updatePointerMode = () => {
			setIsCoarsePointer(media.matches)
		}

		updatePointerMode()
		media.addEventListener("change", updatePointerMode)

		return () => {
			media.removeEventListener("change", updatePointerMode)
		}
	}, [])

	useEffect(() => {
		if (isCoarsePointer) {
			return
		}

		const handleMouseMove = (event: MouseEvent) => {
			setCursor({
				x: event.clientX,
				y: event.clientY,
				visible: true,
			})
		}

		const handleMouseLeave = () => {
			setCursor((previous) => ({ ...previous, visible: false }))
		}

		window.addEventListener("mousemove", handleMouseMove)
		document.addEventListener("mouseleave", handleMouseLeave)

		return () => {
			window.removeEventListener("mousemove", handleMouseMove)
			document.removeEventListener("mouseleave", handleMouseLeave)
		}
	}, [isCoarsePointer])

	return (
		<div className="relative isolate min-h-screen overflow-hidden bg-background text-foreground">
			<ScrollToTopButton />
			{!isCoarsePointer && (
				<div
					aria-hidden="true"
					className="pointer-events-none fixed z-50 hidden md:block border-white/80"
					style={{
						left: cursor.x,
						top: cursor.y,
						transform: "translate(-50%, -50%)",
						opacity: cursor.visible ? 0.8 : 0,
						transition:
							"left 420ms cubic-bezier(0.16,1,0.3,1), top 420ms cubic-bezier(0.16,1,0.3,1), opacity 320ms ease",
					}}>
					<div className="relative flex items-center justify-center">
						<div className="relative size-36 rounded-full border-2 border-white/70 bg-white/18 shadow-[0_30px_60px_-24px_rgba(15,23,42,0.75)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/35 dark:bg-slate-900/22">
							<div className="absolute -inset-3 rounded-full bg-white/22 blur-2xl dark:bg-white/12" />
							<div className="relative z-10 flex size-full items-center justify-center overflow-hidden rounded-full border border-white/70 bg-white/26 text-center backdrop-blur-xl backdrop-saturate-200 dark:border-white/30 dark:bg-slate-900/20">
								<div className="absolute inset-0 bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.78),transparent_42%),radial-gradient(circle_at_72%_72%,rgba(255,255,255,0.22),transparent_58%),linear-gradient(135deg,rgba(255,255,255,0.35),transparent_55%)] dark:bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.34),transparent_42%),radial-gradient(circle_at_72%_72%,rgba(255,255,255,0.14),transparent_58%),linear-gradient(135deg,rgba(255,255,255,0.18),transparent_55%)]" />
							</div>
							<div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/24 backdrop-blur-sm dark:border-white/35 dark:bg-white/10" />
						</div>
					</div>
				</div>
			)}

			{/* START: Page Backdrop Elements */}
			<div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
				<div className="absolute -left-40 -top-28 h-80 w-80 rounded-full bg-primary/36 blur-3xl dark:bg-primary/28" />
				<div className="absolute -right-24 top-36 h-96 w-96 rounded-full bg-secondary/70 blur-3xl dark:bg-secondary/35" />
				<div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-foreground/18 blur-3xl dark:bg-foreground/12" />
				<div className="bg-motion-drift bg-motion-delay-1 absolute left-[43%] top-[7%] h-44 w-44 -translate-x-1/2 rounded-[2.5rem] bg-white/58 dark:bg-white/22" />
				<div className="bg-motion-rotate bg-motion-delay-2 absolute right-[3%] top-[15%] h-36 w-36 rotate-12 rounded-3xl bg-secondary/85 dark:bg-secondary/40" />
				<div className="bg-motion-float bg-motion-delay-3 absolute bottom-[38%] left-[36%] h-48 w-48 -rotate-12 rounded-full bg-primary/46 dark:bg-primary/34" />
				<div className="bg-motion-drift absolute bottom-[12%] right-[20%] h-56 w-56 rounded-[3rem] bg-secondary/60 dark:bg-secondary/25" />
				{/* Brand Background Gradient Start */}
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(143,255,224,0.18),transparent_35%),radial-gradient(circle_at_88%_14%,rgba(0,49,58,0.55),transparent_40%),linear-gradient(to_bottom,transparent,rgba(143,255,224,0.08),transparent)] dark:bg-[radial-gradient(circle_at_12%_10%,rgba(143,255,224,0.22),transparent_35%),radial-gradient(circle_at_88%_14%,rgba(0,49,58,0.22),transparent_40%),linear-gradient(to_bottom,transparent,rgba(143,255,224,0.12),transparent)]" />
				{/* Brand Background Gradient End */}
				<div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.75)_1px,transparent_1px)] bg-size-[16px_16px] opacity-[0.12] dark:opacity-[0.05]" />
				<div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.32)_0%,transparent_30%,rgba(148,163,184,0.2)_50%,transparent_70%,rgba(255,255,255,0.22)_100%)] opacity-[0.26] dark:opacity-[0.12]" />
				<div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,rgba(15,23,42,0.1)_0_1px,transparent_1px_12px)] opacity-[0.5] dark:opacity-[0.12]" />
				<div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(15,23,42,0.1)_0_1px,transparent_1px_12px)] opacity-[0.5] dark:opacity-[0.12]" />
			</div>
			{/* END: Page Backdrop Elements */}

			{/* START: Header */}
			<header className="relative z-10 mx-auto flex max-w-7xl items-center px-4 py-6 sm:px-6 lg:px-8">
				<Link
					href="/"
					variant="unstyled"
					size="none">
					<AppLogo className="h-20 w-auto" />
				</Link>
			</header>
			{/* END: Header */}

			{/* START: Hero Section */}
			<section
				data-cursor-label="Your job search"
				className="relative z-10 mx-auto max-w-7xl px-4 pb-18 pt-10 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
				<div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
					<div className="space-y-8">
						<div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-4 py-2 text-sm text-foreground shadow-sm backdrop-blur-sm dark:text-primary">
							<Briefcase className="size-4" />
							<span>Your job search, on autopilot</span>
						</div>

						<div className="space-y-5">
							<h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
								<span className="bg-linear-to-r from-primary via-foreground to-primary bg-clip-text text-transparent dark:via-white">
									Wake up to new jobs, with the applications already written.
								</span>
							</h1>
							<p className="max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
								Upload your CV once. Every day Black Mail finds jobs that fit
								you, writes a cover letter for each one and sends your
								application from your own email address.
							</p>
							<p className="max-w-xl text-base leading-7 text-muted-foreground/90">
								You approve every application, or let it run on autopilot.
							</p>
						</div>

						<div className="flex flex-wrap gap-3">
							<Link
								href="/register"
								variant="outline"
								size="lg"
								className={`text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground bg-background/70 shadow-lg shadow-primary/20 backdrop-blur-sm ${magnifyHoverClass}`}>
								start applying
								<ArrowRight className="size-4" />
							</Link>
							<Link
								href="/cv-check"
								variant="outline"
								size="lg"
								className={`text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground border-border/70 bg-background/70 backdrop-blur-sm ${magnifyHoverClass}`}>
								<FileSearch className="size-4" />
								check your CV free
							</Link>
						</div>

						<div className="grid gap-3 sm:grid-cols-3">
							{heroSteps.map(({ icon: Icon, label, description }) => (
								<GlassCard
									key={label}
									className={`p-4 ${magnifyHoverClass}`}>
									<div className="flex items-center gap-2">
										<Icon className="size-4 text-primary" />
										<p className="text-sm font-semibold">{label}</p>
									</div>
									<p className="mt-2 text-sm text-muted-foreground">
										{description}
									</p>
								</GlassCard>
							))}
						</div>
					</div>

					<div
						className="relative"
						data-cursor-label="Today's matches">
						{/* START: First Card Local Backdrop Elements */}
						<div className="pointer-events-none absolute -inset-x-8 -inset-y-10 z-0 overflow-visible">
							<div className="bg-motion-float bg-motion-delay-1 absolute left-[2%] top-[8%] h-32 w-32 rounded-[1.6rem] bg-white/62 dark:bg-white/24" />
							<div className="bg-motion-rotate bg-motion-delay-2 absolute -right-[2%] top-[14%] h-28 w-28 rotate-12 rounded-2xl bg-sky-200/66 dark:bg-sky-400/32" />
							<div className="bg-motion-drift bg-motion-delay-3 absolute bottom-[14%] left-[14%] h-36 w-36 -rotate-12 rounded-full bg-primary/48 dark:bg-primary/36" />
							<div className="bg-motion-float absolute -bottom-[2%] right-[4%] h-40 w-40 rounded-[2.1rem] bg-slate-200/58 dark:bg-slate-300/26" />
						</div>
						{/* END: First Card Local Backdrop Elements */}

						<Card
							className={`relative z-10 overflow-hidden ${magnifyHoverClass}`}>
							<CardHeader className="relative z-10 space-y-5 pb-3">
								<div className="flex items-center justify-between gap-3">
									<div>
										<p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
											While you slept
										</p>
										<CardTitle className="mt-2 text-2xl">
											Today's matches
										</CardTitle>
									</div>
									<div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
										<Briefcase className="size-6" />
									</div>
								</div>
							</CardHeader>
							<CardContent className="relative z-10 space-y-3 pb-20">
								{mockMatches.map((match) => (
									<GlassInner
										key={match.title}
										className="flex items-center gap-3 p-3">
										<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-foreground dark:text-primary">
											{match.score}%
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between gap-2">
												<span className="truncate text-sm font-medium">
													{match.title}
												</span>
												<span className="shrink-0 text-xs text-muted-foreground">
													{match.company}
												</span>
											</div>
											<div className="flex items-center gap-1.5">
												<CheckCircle2 className="size-3.5 shrink-0 text-primary" />
												<p className="truncate text-sm text-muted-foreground">
													{match.status}
												</p>
											</div>
										</div>
									</GlassInner>
								))}
							</CardContent>
						</Card>

						<GlassCard
							className={`absolute -bottom-6 -left-6 z-20 hidden w-60 p-4 lg:block ${magnifyHoverClass}`}>
							<div className="flex items-start gap-3">
								<div className="rounded-2xl bg-primary/10 p-2 text-primary">
									<BellRing className="size-5" />
								</div>
								<div>
									<p className="text-sm font-medium">Acme Ltd replied</p>
									<p className="mt-1 text-sm text-muted-foreground">
										"We'd like to invite you for an interview on Monday."
									</p>
								</div>
							</div>
						</GlassCard>
					</div>
				</div>
			</section>
			{/* END: Hero Section */}

			{/* START: How It Works Section */}
			<section
				data-cursor-label="How it works"
				id="how-it-works"
				className="relative z-10 border-y border-white/25 bg-white/38 py-16 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/28">
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="mx-auto max-w-3xl text-center">
						<p className="text-sm font-medium uppercase tracking-[0.28em] text-primary">
							How it works
						</p>
						<h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
							Set it up once. It applies every day.
						</h2>
						<p className="mt-4 text-lg leading-8 text-muted-foreground">
							The hours you spent searching, rewriting cover letters and
							filling in forms now take a few taps.
						</p>
					</div>

					<div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
						{howItWorks.map(({ icon: Icon, title, description }, index) => (
							<GlassCard
								key={title}
								className="group p-6 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.04] hover:shadow-lg">
								<div className="flex items-center justify-between">
									<div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
										<Icon className="size-5" />
									</div>
									<span className="text-3xl font-semibold text-primary/30">
										{index + 1}
									</span>
								</div>
								<h3 className="mt-5 text-lg font-semibold">{title}</h3>
								<p className="mt-3 text-sm leading-6 text-muted-foreground">
									{description}
								</p>
							</GlassCard>
						))}
					</div>
				</div>
			</section>
			{/* END: How It Works Section */}

			{/* START: Job Showcase Section */}
			<section
				data-cursor-label="Jobs, up close"
				className="relative z-10 mx-auto max-w-7xl space-y-16 px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
				{jobShowcase.map(
					(
						{ eyebrow, title, description, image, width, height, alt, phone },
						index
					) => (
						<div
							key={image}
							className="grid items-center gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-12">
							<div className={index % 2 === 1 ? "lg:order-2" : ""}>
								<p className="text-sm font-medium uppercase tracking-[0.28em] text-primary">
									{eyebrow}
								</p>
								<h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
									{title}
								</h2>
								<p className="mt-4 text-lg leading-8 text-muted-foreground">
									{description}
								</p>
							</div>

							{/* The phone sits over the bottom-right corner; the margins
							    keep it inside the page on small screens. */}
							<div className={phone ? "relative mr-4 mb-8 sm:mr-6" : ""}>
								<div className="overflow-hidden rounded-2xl border border-white/40 shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:shadow-black/40">
									<img
										src={`/img/landing/${image}-light.webp`}
										alt={alt}
										width={width}
										height={height}
										loading="lazy"
										decoding="async"
										className="block h-auto w-full dark:hidden"
									/>
									<img
										src={`/img/landing/${image}-dark.webp`}
										alt={alt}
										width={width}
										height={height}
										loading="lazy"
										decoding="async"
										className="hidden h-auto w-full dark:block"
									/>
								</div>

								{phone && (
									<div className="absolute -right-4 -bottom-8 w-[24%] min-w-24 overflow-hidden rounded-[1.25rem] border-[5px] border-slate-900 bg-slate-900 shadow-2xl shadow-slate-900/40 sm:-right-6 sm:rounded-[1.75rem] sm:border-[7px] dark:border-slate-700 dark:shadow-black/60">
										<img
											src={`/img/landing/${phone.image}-light.webp`}
											alt={phone.alt}
											width={phone.width}
											height={phone.height}
											loading="lazy"
											decoding="async"
											className="block h-auto w-full dark:hidden"
										/>
										<img
											src={`/img/landing/${phone.image}-dark.webp`}
											alt={phone.alt}
											width={phone.width}
											height={phone.height}
											loading="lazy"
											decoding="async"
											className="hidden h-auto w-full dark:block"
										/>
									</div>
								)}
							</div>
						</div>
					)
				)}
			</section>
			{/* END: Job Showcase Section */}

			{/* START: CV Check Section */}
			<section
				data-cursor-label="Free CV check"
				className="relative z-10 mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
				<Card
					className={`overflow-hidden bg-linear-to-br from-primary/18 via-white/52 to-white/36 shadow-xl dark:from-primary/20 dark:via-slate-950/40 dark:to-slate-950/28 ${magnifyHoverClass}`}>
					<CardContent className="grid gap-8 p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:p-10">
						<div>
							<p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.28em] text-primary">
								<FileSearch className="size-4" />
								Free CV check
							</p>
							<h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
								Is your CV getting you interviews?
							</h2>
							<p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
								Upload it, paste a job ad, and find out in under a minute. No
								sign-up, and your CV isn't saved.
							</p>
							<ul className="mt-6 grid gap-3 sm:grid-cols-2">
								{cvCheckPoints.map((point) => (
									<li
										key={point}
										className="flex items-start gap-2 text-sm leading-6 text-foreground/90">
										<CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
										{point}
									</li>
								))}
							</ul>
						</div>

						<Link
							href="/cv-check"
							variant="outline"
							size="lg"
							className={`text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground w-full justify-center lg:min-w-64 ${magnifyHoverClass}`}>
							check your CV free
							<ArrowRight className="size-4" />
						</Link>
					</CardContent>
				</Card>
			</section>
			{/* END: CV Check Section */}

			{/* START: Also Included Section */}
			<section
				data-cursor-label="Also in the app"
				id="more"
				className="relative z-10 mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
				<div className="mb-10 max-w-3xl">
					<p className="text-sm font-medium uppercase tracking-[0.28em] text-primary">
						Also in the app
					</p>
					<h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
						Your inbox, your chats and your news, next to your job search.
					</h2>
				</div>

				<div className="grid gap-6 lg:grid-cols-3">
					{alsoIncluded.map(({ icon: Icon, eyebrow, title, description }) => (
						<Card
							key={eyebrow}
							className={`overflow-hidden ${magnifyHoverClass}`}>
							<CardHeader className="pb-4">
								<div className="flex items-center gap-3">
									<div className="rounded-2xl bg-primary/10 p-3 text-primary">
										<Icon className="size-5" />
									</div>
									<div>
										<p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
											{eyebrow}
										</p>
										<CardTitle className="mt-1">{title}</CardTitle>
									</div>
								</div>
							</CardHeader>
							<CardContent>
								<p className="text-sm leading-6 text-muted-foreground">
									{description}
								</p>
							</CardContent>
						</Card>
					))}
				</div>

				<div className="mt-6 grid gap-3 sm:grid-cols-3">
					{extras.map(({ icon: Icon, text }) => (
						<GlassCard
							key={text}
							className={`flex items-start gap-3 p-4 ${magnifyHoverClass}`}>
							<Icon className="mt-0.5 size-5 shrink-0 text-primary" />
							<p className="text-sm leading-6 text-foreground/90">{text}</p>
						</GlassCard>
					))}
				</div>
			</section>
			{/* END: Also Included Section */}

			{/* START: Read Receipts Section */}
			<section
				data-cursor-label="Read receipts"
				id="read-receipts"
				className="relative z-10 mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
				<GlassCard className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:p-10">
					<div>
						<p className="text-sm font-medium uppercase tracking-[0.28em] text-primary">
							Read receipts
						</p>
						<h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
							Know when they've read it.
						</h2>
						<p className="mt-4 leading-7 text-muted-foreground">
							Every email you send carries a tick that follows it from your
							outbox to their inbox, and turns the moment it's opened. That
							includes your job applications, so you know which employers have
							read yours before you follow up.
						</p>
					</div>

					<ol className="space-y-3">
						{receiptStages.map(({ status, label, description }) => (
							<li
								key={status}
								className="flex items-center gap-4 rounded-2xl border border-border/60 bg-background/50 px-4 py-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
									<MailStatusIcon
										status={status}
										className="size-4"
									/>
								</span>
								<p className="text-sm">
									<span className="font-medium">{label}</span>
									<span className="text-muted-foreground"> · {description}</span>
								</p>
							</li>
						))}
					</ol>
				</GlassCard>
			</section>
			{/* END: Read Receipts Section */}

			{/* START: FAQ Section */}
			<section
				data-cursor-label="Questions"
				id="faq"
				className="relative z-10 mx-auto max-w-3xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
				<h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
					Questions
				</h2>
				<div className="mt-8 space-y-3">
					{faqs.map(({ question, answer }) => (
						<GlassCard
							key={question}
							className="p-0">
							<details className="group p-5">
								<summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
									{question}
									<ArrowRight className="size-4 shrink-0 text-primary transition-transform group-open:rotate-90" />
								</summary>
								<p className="mt-3 text-sm leading-6 text-muted-foreground">
									{answer}
								</p>
							</details>
						</GlassCard>
					))}
				</div>
			</section>
			{/* END: FAQ Section */}

			{/* START: Closing CTA Section */}
			<section
				data-cursor-label="Get started"
				className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
				<div className="mx-auto max-w-3xl text-center">
					<h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
						Your next job is probably already posted.
					</h2>
					<p className="mt-4 text-lg leading-8 text-muted-foreground">
						Let Black Mail find it, write the application and send it, while
						you get on with your day.
					</p>
					<div className="mt-8 flex flex-wrap justify-center gap-3">
						<Link
							href="/register"
							variant="outline"
							size="lg"
							className={`text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground bg-background/70 shadow-lg shadow-primary/20 backdrop-blur-sm ${magnifyHoverClass}`}>
							<Send className="size-4" />
							start applying
						</Link>
						<Link
							href="/cv-check"
							variant="outline"
							size="lg"
							className={`text-foreground dark:text-primary hover:text-primary-foreground dark:hover:text-primary-foreground border-border/70 bg-background/70 backdrop-blur-sm ${magnifyHoverClass}`}>
							check your CV free
						</Link>
					</div>
				</div>
			</section>
			{/* END: Closing CTA Section */}

			<footer className="relative z-10 px-4 py-8">
				<LegalLinks />
			</footer>
		</div>
	)
}

export default Welcome
