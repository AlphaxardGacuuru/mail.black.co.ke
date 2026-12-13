import { APP_URL } from "@/utils/app"

export default function Connect() {
	return (
		<main className="stack">
			<h1>Connect Black Mail</h1>
			<p className="muted">
				The extension fills in job application forms with your answers from
				Black Mail. Connect it from your Black Mail settings to start.
			</p>
			<button
				className="primary"
				onClick={() =>
					browser.tabs.create({ url: `${APP_URL}/settings/browser-extension` })
				}>
				Open Black Mail settings
			</button>
		</main>
	)
}
