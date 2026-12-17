import Link from "@/components/Link"
import { APP_URL } from "@/utils/app"

export default function Connect() {
	return (
		<main className="stack">
			<h1>Connect Black Mail</h1>
			<p className="muted">
				The extension fills in job application forms with your answers from
				Black Mail. Connect it from your Black Mail settings to start.
			</p>
			<Link
				variant="outline"
				className="self-start"
				href={`${APP_URL}/settings/browser-extension`}>
				Open Black Mail settings
			</Link>
		</main>
	)
}
