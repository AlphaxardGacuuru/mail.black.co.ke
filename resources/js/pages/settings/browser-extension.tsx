import { Check, Copy, Download } from "lucide-react"
import Heading from "@/components/heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Link } from "@/components/ui/link"
import { Skeleton } from "@/components/ui/skeleton"
import { useClipboard } from "@/hooks/use-clipboard"
import { Head } from "@/lib/spa"
import toast from "@/lib/toast"
import {
	useBrowserExtension,
	useConnectExtension,
	useDisconnectExtension,
	useInstalledExtension,
} from "@/queries/browser-extension"
import { errorMessage } from "@/queries/job-search"
import { edit } from "@/routes/browser-extension"

// Built by `npm run release` in extension/. Until the extension is in the
// Chrome Web Store, people load this into Chrome themselves.
const DOWNLOAD_URL = "/downloads/black-mail-extension.zip"
const EXTENSIONS_PAGE = "chrome://extensions"

export default function BrowserExtension() {
	const { data, isLoading } = useBrowserExtension()
	const installed = useInstalledExtension()
	const connect = useConnectExtension()
	const disconnect = useDisconnectExtension()
	const [copied, copy] = useClipboard()

	const onError = (error: Error) =>
		toast.error(errorMessage(error, error.message))

	return (
		<>
			<Head title="Browser extension" />

			<div className="space-y-6">
				<Heading
					variant="small"
					title="Browser extension"
					description="Apply on employers' own sites from your browser"
				/>

				<Card>
					<CardContent className="space-y-4">
						<p className="text-sm text-muted-foreground">
							Some jobs can only be applied for on the employer's site. The
							extension reads the form in your browser, fills it in with your
							answers from Black Mail and attaches your CV. You check it and
							press Submit, and the job is marked as applied here.
						</p>

						<div className="flex flex-wrap items-center gap-2 text-sm">
							<span className="font-medium">This browser:</span>
							{installed ? (
								<Badge variant="secondary">Installed (v{installed})</Badge>
							) : (
								<Badge variant="outline">Not installed</Badge>
							)}
						</div>

						<div className="flex flex-wrap items-center gap-2 text-sm">
							<span className="font-medium">Your account:</span>
							{isLoading ? (
								<Skeleton className="h-5 w-24" />
							) : data?.connected ? (
								<Badge variant="secondary">
									Connected
									{data.lastUsedAt
										? `, last used ${new Date(data.lastUsedAt).toLocaleDateString()}`
										: ""}
								</Badge>
							) : (
								<Badge variant="outline">Not connected</Badge>
							)}
						</div>

						<div className="flex flex-wrap gap-2">
							<Button
								disabled={!installed || connect.isPending}
								onClick={() =>
									connect.mutate(undefined, {
										onSuccess: (response) => toast.success(response.message),
										onError,
									})
								}>
								{data?.connected ? "Connect again" : "Connect"}
							</Button>

							{data?.connected && (
								<Button
									variant="secondary"
									disabled={disconnect.isPending}
									onClick={() =>
										disconnect.mutate(undefined, {
											onSuccess: (response) => toast.success(response.message),
											onError,
										})
									}>
									Disconnect
								</Button>
							)}
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardContent className="space-y-4">
						<div className="space-y-1">
							<h3 className="font-medium">
								{installed ? "Update the extension" : "Install the extension"}
							</h3>
							<p className="text-sm text-muted-foreground">
								The extension isn't in the Chrome Web Store yet, so for now you
								add it to Chrome yourself. It takes about two minutes and works
								in Chrome, Edge, Brave and other Chromium browsers on a
								computer.
							</p>
						</div>

						<Link
							variant="outline"
							className="normal-case"
							href={DOWNLOAD_URL}
							download>
							<Download />
							Download the extension (.zip)
						</Link>

						<ol className="list-decimal space-y-3 pl-5 text-sm">
							<li>
								Unzip the download. You get a folder called{" "}
								<span className="font-medium">black-mail-extension</span>. Move
								it somewhere you'll keep it, like Documents: Chrome runs the
								extension from that folder, so deleting it removes the
								extension.
							</li>
							<li>
								<span>Open this address in a new Chrome tab:</span>
								<span className="mt-1.5 flex flex-wrap items-center gap-2">
									<code className="rounded-md bg-muted px-2 py-1">
										{EXTENSIONS_PAGE}
									</code>
									<Button
										size="sm"
										variant="secondary"
										onClick={() =>
											copy(EXTENSIONS_PAGE).then(
												(done) => done && toast.success("Address Copied")
											)
										}>
										{copied ? <Check /> : <Copy />}
										{copied ? "Copied" : "Copy"}
									</Button>
								</span>
								<span className="mt-1.5 block text-muted-foreground">
									Chrome doesn't let websites link to its settings pages, so
									paste it into the address bar.
								</span>
							</li>
							<li>
								Turn on <span className="font-medium">Developer mode</span>, the
								switch at the top right of that page.
							</li>
							<li>
								Press <span className="font-medium">Load unpacked</span> and
								choose the{" "}
								<span className="font-medium">black-mail-extension</span> folder
								(the one with manifest.json directly inside it).
							</li>
							<li>
								Pin it so it's easy to find: press the puzzle piece icon next to
								Chrome's address bar, then the pin beside{" "}
								<span className="font-medium">Black Mail Job Applications</span>
								.
							</li>
							<li>
								Come back to this page, reload it, and press{" "}
								<span className="font-medium">Connect</span> above.
							</li>
						</ol>

						<div className="space-y-1 text-sm text-muted-foreground">
							<p>
								Chrome may warn you about extensions in developer mode when it
								starts. That's expected for extensions that aren't from the
								store; choose to keep it.
							</p>
							<p>
								To update, download the zip again, replace the contents of your
								black-mail-extension folder with the new files, then press the
								reload arrow on the extension's card in {EXTENSIONS_PAGE}. You
								stay connected.
							</p>
						</div>
					</CardContent>
				</Card>
			</div>
		</>
	)
}

BrowserExtension.layout = {
	breadcrumbs: [
		{
			title: "Browser extension",
			href: edit(),
		},
	],
}
