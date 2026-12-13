import { APP_URL } from "@/utils/app"
import { token } from "@/utils/connection"

/**
 * Runs on Black Mail itself, so its settings page can see the extension is
 * installed and hand it a token (resources/js/pages/settings/browser-extension.tsx).
 */
export default defineContentScript({
	matches: [`${APP_URL}/*`],
	runAt: "document_start",
	main() {
		document.documentElement.dataset.blackMailExtension =
			browser.runtime.getManifest().version

		const reply = (type: string) =>
			window.postMessage(
				{
					source: "black-mail-extension",
					type,
				},
				location.origin
			)

		window.addEventListener("message", async (event) => {
			if (event.source !== window || event.origin !== location.origin) {
				return
			}

			const message = event.data

			if (message?.source !== "black-mail") {
				return
			}

			if (message.type === "connect" && typeof message.token === "string") {
				await token.setValue(message.token)
				reply("connected")
			}

			if (message.type === "disconnect") {
				await token.setValue(null)
				reply("disconnected")
			}
		})
	},
})
