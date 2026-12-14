import LegalDocument, { type LegalSection } from "@/components/legal/legal-document"
import { LEGAL } from "@/lib/legal"

export const isPublic = true

const sections: LegalSection[] = [
	{
		id: "about",
		title: "About these terms",
		body: (
			<>
				<p>
					These Terms of Service ("Terms") are a binding agreement between you and{" "}
					{LEGAL.operator} ("we", "us"), the operator of {LEGAL.appName} at{" "}
					<a href={LEGAL.website}>{LEGAL.website}</a>, its installable app and its
					browser extension (together, the "Service"). By creating an account,
					continuing with Google or otherwise using the Service, you accept these
					Terms and our <a href="/privacy">Privacy Policy</a>. If you do not agree,
					do not use the Service.
				</p>
				<p>
					These Terms are governed by the laws of Kenya, including the Consumer
					Protection Act, 2012, the Data Protection Act, 2019, the Kenya
					Information and Communications Act, 1998 and the Computer Misuse and
					Cybercrimes Act, 2018. Nothing in these Terms takes away rights you have
					under those laws that cannot be waived.
				</p>
			</>
		),
	},
	{
		id: "eligibility",
		title: "Eligibility and your account",
		body: (
			<>
				<p>
					You must be at least 18 years old to use the Service, or have the consent
					and supervision of a parent or legal guardian who accepts these Terms on
					your behalf. The job search tools are only for account holders aged 18
					or over.
				</p>
				<ul>
					<li>Give accurate information and keep it up to date.</li>
					<li>
						Keep your password, two-factor codes and devices secure. You are
						responsible for activity on your account and your mailboxes. Tell us at
						once at <a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>{" "}
						if you think either has been compromised.
					</li>
					<li>
						Do not impersonate another person or organisation, or create accounts
						or mailboxes in someone else's name without their authority.
					</li>
				</ul>
			</>
		),
	},
	{
		id: "service",
		title: "What the Service does",
		body: (
			<>
				<p>
					{LEGAL.appName} gives you mailboxes on our domain or on your own domain,
					and lets you send, receive and organise email, chat with other users
					(including attachments and live location sharing), post stories, and use
					AI tools and a job search tool. Email is sent and received through our
					email provider, Mailgun.
				</p>
				<p>
					We may add, change or remove features, and we may set limits on how many
					mailboxes, messages, attachments, AI requests or job applications an
					account can use, to keep the Service reliable and protect our sending
					reputation.
				</p>
			</>
		),
	},
	{
		id: "acceptable-use",
		title: "Acceptable use of email and chat",
		body: (
			<>
				<p>You must not use the Service to send, post or do anything that:</p>
				<ul>
					<li>
						is spam, including bulk or unsolicited commercial email, or mail to
						bought, rented or scraped address lists;
					</li>
					<li>
						is phishing, a scam, fraud, or pretends to come from someone it does
						not;
					</li>
					<li>
						contains or links to malware, or tries to break, overload, probe or
						gain unauthorised access to the Service, other accounts or other
						systems;
					</li>
					<li>
						is unlawful, defamatory, hateful, harassing, threatening, or incites
						violence or discrimination;
					</li>
					<li>
						is sexually explicit involving minors, or sexualises or endangers
						children in any way;
					</li>
					<li>
						infringes copyright or other intellectual property rights, or shares
						someone else's private information without consent; or
					</li>
					<li>
						breaks the Computer Misuse and Cybercrimes Act, 2018, the Kenya
						Information and Communications Act, 1998 or any other law.
					</li>
				</ul>
				<p>
					You are responsible for the messages you send and for having a lawful
					basis to email the people you write to.
				</p>
			</>
		),
	},
	{
		id: "custom-domains",
		title: "Custom domains",
		body: (
			<>
				<p>If you connect your own domain, you confirm that:</p>
				<ul>
					<li>
						you own the domain or are authorised by its owner to use it for email;
					</li>
					<li>
						you will add and keep the DNS records we show you (such as MX, SPF and
						DKIM) correct, and that mail may stop working if they change; and
					</li>
					<li>
						you are responsible for the mailboxes you create on it and for the mail
						sent from them.
					</li>
				</ul>
				<p>
					Your domain stays yours. Your registrar and DNS host are separate
					services, and we are not responsible for their availability or charges.
				</p>
			</>
		),
	},
	{
		id: "suspension",
		title: "Limits, suspension and abuse",
		body: (
			<>
				<p>
					To protect other users and our ability to deliver mail, we may pause
					sending, limit, suspend or remove a mailbox, domain or account that
					breaks these Terms, causes high bounce or complaint rates, is reported
					for abuse, or puts the Service at risk. We may also remove content and
					report illegal activity to the authorities.
				</p>
				<p>
					Where reasonable, we will tell you why and give you a chance to respond,
					unless the law or the risk of further harm prevents it.
				</p>
			</>
		),
	},
	{
		id: "ai",
		title: "AI features",
		body: (
			<>
				<p>
					The Service uses AI (Google Gemini) to suggest replies, write and rewrite
					emails, read and tailor CVs, match jobs and suggest answers to
					application forms. To do this, the content you ask it to work on, such
					as an email or thread, your CV or a job posting, is sent to the AI
					provider.
				</p>
				<p>
					AI output can be wrong, incomplete or inappropriate. Review anything
					written by AI before you send it. You are responsible for every email
					and application sent from your account, whether you or the AI wrote it.
				</p>
			</>
		),
	},
	{
		id: "job-search",
		title: "Job search and applications on your behalf",
		body: (
			<>
				<p>
					The job search tool reads your CV with AI, finds jobs on careers pages,
					job boards and the job alert emails in your mailbox, matches them to
					your profile, drafts cover letters and can apply for you.
				</p>
				<p>
					When you agree to let the Service apply on your behalf (and when you
					turn on automatic applying), you authorise us to send job applications
					in your name to employers and job sites, within the daily limit and
					preferences you set. Applications are sent from your job search address
					with your CV, cover letter and contact details attached, or are filled
					in on the employer's own application form by an automated browser. You
					can review drafts first, change your limits, or turn automatic applying
					off at any time in the job search settings.
				</p>
				<ul>
					<li>
						You are responsible for the truth and accuracy of your CV, contact
						details and answers. Do not claim qualifications, experience or
						rights to work that you do not have.
					</li>
					<li>
						Employers and job sites are independent of us. We do not guarantee
						that any application will be received, read or answered, or that you
						will get a job, and we are not responsible for their decisions or how
						they handle your data.
					</li>
					<li>
						Some job sites restrict automated applications. You are responsible
						for checking that applying this way is acceptable to the employer or
						site, and we may stop applying to any site.
					</li>
					<li>
						Your job search address is created for job applications and replies to
						them, and cannot be changed or removed later.
					</li>
				</ul>
			</>
		),
	},
	{
		id: "extension",
		title: "Browser extension",
		body: (
			<p>
				The {LEGAL.appName} Job Applications browser extension fills in
				application forms in your own browser with answers from your account and
				attaches your CV. It only fills the form; you check it and press Submit
				yourself, and you are responsible for what you submit. How the extension
				handles data is explained in our <a href="/privacy#extension">Privacy Policy</a>.
			</p>
		),
	},
	{
		id: "content",
		title: "Your content",
		body: (
			<p>
				You keep ownership of the emails, chats, stories, files and CVs you send
				or upload. You give us a non-exclusive, royalty-free licence to store,
				process, transmit and display them only as needed to run the Service for
				you, including sending them to our service providers as described in the
				Privacy Policy. This licence ends when the content or your account is
				deleted, apart from copies already delivered to others and backups kept
				for a limited time.
			</p>
		),
	},
	{
		id: "termination",
		title: "Closing your account",
		body: (
			<>
				<p>
					You can delete your account at any time from Settings. This deletes your
					mail, chats, CVs, files and your mailboxes as described in our{" "}
					<a href="/privacy">Privacy Policy</a>. Mail you have already sent stays
					with the people who received it. Save anything you want to keep before
					you delete your account.
				</p>
				<p>
					We may suspend or close your account if you break these Terms, if
					required by law, or to protect users or the Service.
				</p>
			</>
		),
	},
	{
		id: "liability",
		title: "Disclaimers and liability",
		body: (
			<>
				<p>
					The Service is provided "as is" and "as available". We work to keep it
					running and secure, but we do not promise it will be uninterrupted or
					error free, or that every email will be delivered. Keep your own copies
					of important messages.
				</p>
				<p>
					To the extent the law allows, we are not liable for indirect or
					consequential loss, loss of profits, loss of opportunity (including any
					job opportunity), or loss of data, and our total liability to you for any
					claim is limited to the amount you paid us in the 12 months before the
					claim. Nothing in these Terms limits liability for fraud, for death or
					personal injury caused by negligence, or any liability that cannot be
					limited under Kenyan law.
				</p>
				<p>
					You agree to compensate us for claims brought by others arising from
					mail or content you send, applications made with information you gave,
					or your breach of these Terms.
				</p>
			</>
		),
	},
	{
		id: "changes",
		title: "Changes to the Service and these Terms",
		body: (
			<p>
				We may update these Terms to reflect changes to the Service or the law. We
				will post the new version here, update the date above and, for material
				changes, notify you in the app or by email before they take effect. If you
				keep using the Service after that, you accept the updated Terms.
			</p>
		),
	},
	{
		id: "law",
		title: "Governing law and disputes",
		body: (
			<p>
				These Terms are governed by the laws of Kenya. If you have a complaint,
				contact us first and we will try to resolve it within 30 days. Any dispute
				we cannot resolve will be decided by the courts of Kenya.
			</p>
		),
	},
	{
		id: "contact",
		title: "Contact us",
		body: (
			<p>
				Questions about these Terms: email{" "}
				<a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>. To
				report spam, phishing or other abuse sent through the Service, email the
				same address with the message attached.
			</p>
		),
	},
]

export default function Terms() {
	return (
		<LegalDocument
			title="Terms of Service"
			intro={
				<p>
					Please read these Terms carefully. They explain your rights and
					obligations when you use {LEGAL.appName} for email, chat, AI writing
					tools and job applications.
				</p>
			}
			sections={sections}
		/>
	)
}
