import LegalDocument, { type LegalSection } from "@/components/legal/legal-document"
import { LEGAL } from "@/lib/legal"

export const isPublic = true

const sections: LegalSection[] = [
	{
		id: "who-we-are",
		title: "Who we are",
		body: (
			<p>
				{LEGAL.appName} is operated by {LEGAL.operator} in Kenya. We are the data
				controller for the personal data described in this policy, and we process
				it in line with the Data Protection Act, 2019 and its regulations. For
				anything about your data, email{" "}
				<a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
			</p>
		),
	},
	{
		id: "data-we-collect",
		title: "Data we collect",
		body: (
			<>
				<p>
					<strong>Account data:</strong> your name, email address, password (stored
					only as a secure hash), phone number (and a hashed copy of it), gender, profile photo, settings
					and notification preferences, and whether you use two-factor
					authentication. If you continue with Google, we receive your name, email
					address, profile photo and Google account ID.
				</p>
				<p>
					<strong>Mail:</strong> the emails you send and receive, with their
					attachments, senders, recipients, labels and starred status, your
					mailboxes and any custom domains you connect. For mail you send, our
					email provider reports delivery, bounces, and when a message is opened
					or a link in it is clicked, and we store these events so you can see
					the status of your mail.
				</p>
				<p>
					<strong>Chats and stories:</strong> chat messages and attachments, your
					live location while you choose to share it in a chat, and stories you
					post (which expire after 24 hours).
				</p>
				<p>
					<strong>Job search data:</strong> if you use the job search tool, your CV
					file and the profile read from it, contact details, cover letter,
					saved answers to application questions, job preferences (such as
					keywords, locations and salary), automatic applying settings and daily
					limit, when you agreed to applications on your behalf, the jobs matched
					to you, and the applications sent and replies received.
				</p>
				<p>
					<strong>Usage and device data:</strong> IP address, browser and device
					type, log in history, when you were last seen, push notification
					subscriptions, records of AI features you used, support tickets you
					open, and who referred you or whom you referred.
				</p>
			</>
		),
	},
	{
		id: "how-we-use",
		title: "How we use your data and our legal bases",
		body: (
			<ul>
				<li>
					<strong>To provide the Service</strong> (performance of our contract with
					you): creating your account and mailboxes, sending, receiving and storing
					mail, chats, stories and notifications, and running the AI and job
					search features you choose to use.
				</li>
				<li>
					<strong>To apply for jobs on your behalf</strong> (your consent, which you
					give in the job search settings and can withdraw at any time by turning
					applications off): finding and matching jobs and sending applications.
				</li>
				<li>
					<strong>To keep the Service safe</strong> (legitimate interests):
					securing accounts, preventing spam, fraud and abuse, protecting our
					sending reputation, and enforcing our Terms.
				</li>
				<li>
					<strong>To improve the Service</strong> (legitimate interests): fixing
					errors, monitoring performance and keeping track of AI costs.
				</li>
				<li>
					<strong>To meet legal obligations:</strong> responding to lawful requests
					and keeping records the law requires.
				</li>
				<li>
					<strong>With your consent:</strong> push notifications and location
					sharing. You can withdraw consent at any time in Settings or your
					browser.
				</li>
			</ul>
		),
	},
	{
		id: "ai",
		title: "AI processing",
		body: (
			<>
				<p>
					Our AI features use Google Gemini. When you use them, the content they
					work on is sent to Google for processing:
				</p>
				<ul>
					<li>
						emails and threads, for reply suggestions, drafts and rewrites;
					</li>
					<li>
						your CV and profile, to read it, improve it and tailor it to jobs;
					</li>
					<li>
						job postings, careers pages and job alert emails in your mailbox, to
						find and match jobs and draft cover letters;
					</li>
					<li>
						the questions on application forms, together with your profile, to
						suggest answers; and
					</li>
					<li>
						a CV you upload to the free CV check, with any job ad you paste, to
						score it and suggest fixes. You don't need an account for it, and we
						don't keep the CV or the job ad afterwards.
					</li>
				</ul>
				<p>
					We do not use AI to make decisions about you that have legal or similarly
					significant effects. Job matches and drafts are suggestions you control
					through your settings.
				</p>
			</>
		),
	},
	{
		id: "job-applications",
		title: "Sharing your CV with employers",
		body: (
			<>
				<p>
					When you use the job search tool to apply, or let it apply for you, we
					share your CV, cover letter, contact details and answers to application
					questions with the employer or job site you are applying to. This
					happens by email from your job search address, or by an automated
					browser filling in the employer's own application form.
				</p>
				<p>
					Employers and job sites decide for themselves how they use and keep your
					application, under their own privacy policies. If a form has a CAPTCHA
					and CAPTCHA solving is turned on, the CAPTCHA challenge (not your CV) is
					sent to a solving service to be completed.
				</p>
			</>
		),
	},
	{
		id: "extension",
		title: "Browser extension",
		body: (
			<>
				<p>
					The {LEGAL.appName} Job Applications extension for Chrome helps you fill
					in job application forms in your own browser. It is connected to your
					account with a token you create in Settings, which it keeps in the
					browser's extension storage. Disconnecting it, or removing the
					extension, removes the token.
				</p>
				<ul>
					<li>
						<strong>What it reads:</strong> only the tab you open it on, when you
						use it. It reads the page address and the application form's
						questions, choices and fields. To work on job sites it asks for
						access to websites when you first use it; it does not read tabs you
						have not opened it on, and does not track your browsing history.
					</li>
					<li>
						<strong>What it sends:</strong> the page address and form questions
						go to the {LEGAL.appName} servers, which suggest answers from your
						profile with AI. The extension then fills in those answers and
						attaches your CV and, when the form asks for one, your cover letter.
						You review the form and press Submit yourself.
					</li>
					<li>
						<strong>How the data is used:</strong> only to fill in job
						applications for you. It is not sold, not used for advertising, and
						not shared with anyone other than the service providers listed below
						and the site you are applying to when you submit.
					</li>
				</ul>
				<p>
					On {LEGAL.appName} itself, the extension also runs a small script so
					the Settings page can see it is installed and hand it the token.
				</p>
			</>
		),
	},
	{
		id: "public",
		title: "What other people can see",
		body: (
			<p>
				People you email or chat with see your name, address, profile photo and
				the messages you send them. Your stories are shown to other users, and
				your live location is shown only in the chat you share it with, until you
				stop. Your phone number is not shown publicly.
			</p>
		),
	},
	{
		id: "sharing",
		title: "Who we share data with",
		body: (
			<>
				<p>
					We do not sell your personal data. Besides employers you apply to, we
					share it only with service providers who process it on our behalf, and
					only as needed:
				</p>
				<ul>
					<li>
						Mailgun, which sends, receives and stores mail in transit for your
						mailboxes and reports delivery, open and click events;
					</li>
					<li>Google, for Google sign-in and for Gemini AI processing;</li>
					<li>
						a CAPTCHA solving service (2Captcha), only when solving is turned on
						and an application form has a CAPTCHA;
					</li>
					<li>
						browser push services (such as Google, Apple and Mozilla), to deliver
						push notifications;
					</li>
					<li>
						our hosting provider, and Laravel Nightwatch for error and performance
						monitoring; and
					</li>
					<li>Bunny Fonts, which serves the fonts used by the app.</li>
				</ul>
				<p>
					We may also disclose data when required by law, a court order or a
					lawful request from a public authority, or to protect the rights and
					safety of our users or the public.
				</p>
			</>
		),
	},
	{
		id: "transfers",
		title: "Transfers outside Kenya",
		body: (
			<p>
				Some of our providers store or process data outside Kenya, for example in
				the European Union or the United States. When we transfer data abroad we
				do so in line with Part VI of the Data Protection Act, 2019, relying on
				providers that offer appropriate safeguards for personal data.
			</p>
		),
	},
	{
		id: "retention",
		title: "How long we keep data",
		body: (
			<>
				<ul>
					<li>
						Mail, chats, CVs, files and job search data: for as long as your account
						is open, or until you delete them.
					</li>
					<li>Stories: 24 hours after you post them.</li>
					<li>Log in history: 180 days.</li>
					<li>
						Job postings we found: about 60 days. Backups and debugging logs are
						overwritten on a rolling basis.
					</li>
				</ul>
				<p>
					When you delete your account, we delete your profile, mail, chats,
					stories, support tickets, CVs and other job search data, the files
					behind them, your sessions and push subscriptions, and your mailboxes
					on Mailgun. Two things are kept:
				</p>
				<ul>
					<li>
						records of AI features used, under your former account ID, so our
						costs stay accurate; and
					</li>
					<li>
						your job search address, which stays reserved on our domain so it is
						never given to anyone else.
					</li>
				</ul>
				<p>
					Mail you sent stays with its recipients, and applications already sent
					stay with the employers who received them.
				</p>
			</>
		),
	},
	{
		id: "security",
		title: "How we protect your data",
		body: (
			<p>
				We use encryption in transit (HTTPS), hashed passwords, optional two-factor
				authentication, access controls and monitoring to protect your data. No
				system is perfectly secure. If a breach is likely to put you at risk, we
				will notify you and the Office of the Data Protection Commissioner as the
				law requires.
			</p>
		),
	},
	{
		id: "rights",
		title: "Your rights",
		body: (
			<>
				<p>Under the Data Protection Act, 2019 you have the right to:</p>
				<ul>
					<li>be informed of how your data is used;</li>
					<li>access the personal data we hold about you;</li>
					<li>have inaccurate or misleading data corrected;</li>
					<li>have your data deleted;</li>
					<li>object to or restrict processing of your data;</li>
					<li>receive your data in a portable format; and</li>
					<li>withdraw consent where we rely on it.</li>
				</ul>
				<p>
					You can update most details, turn off job applications and delete your
					account in Settings. For anything else, email{" "}
					<a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. We will
					respond within the time the law requires. If you are not satisfied, you
					can complain to the Office of the Data Protection Commissioner at{" "}
					<a
						href="https://www.odpc.go.ke"
						target="_blank"
						rel="noreferrer">
						www.odpc.go.ke
					</a>
					.
				</p>
			</>
		),
	},
	{
		id: "cookies",
		title: "Cookies and local storage",
		body: (
			<>
				<p>
					We use only the cookies and browser storage needed to run the Service:
				</p>
				<ul>
					<li>session and security (XSRF) cookies that keep you logged in;</li>
					<li>
						your log in token and a copy of your account details, saved in your
						browser's local storage;
					</li>
					<li>your theme and sidebar preferences; and</li>
					<li>a referral cookie that remembers who invited you.</li>
				</ul>
				<p>
					We do not use advertising or third-party tracking cookies. You can clear
					cookies and site data in your browser at any time, which will log you
					out.
				</p>
			</>
		),
	},
	{
		id: "children",
		title: "Children",
		body: (
			<p>
				The Service is meant for people aged 18 and over. Anyone younger may only
				use it with the consent and supervision of a parent or guardian, and may
				not use the job search tools. If you believe a child has given us personal
				data without that consent, contact us and we will delete it.
			</p>
		),
	},
	{
		id: "changes",
		title: "Changes to this policy",
		body: (
			<p>
				We may update this policy from time to time. We will post the new version
				here and update the date above. For material changes we will also notify
				you in the app or by email.
			</p>
		),
	},
]

export default function Privacy() {
	return (
		<LegalDocument
			title="Privacy Policy"
			intro={
				<p>
					This policy explains what personal data {LEGAL.appName} collects, why,
					who we share it with and the rights you have over it. It also covers
					the {LEGAL.appName} Job Applications browser extension.
				</p>
			}
			sections={sections}
		/>
	)
}
