import Heading from "@/components/heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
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

export default function BrowserExtension() {
	const { data, isLoading } = useBrowserExtension()
	const installed = useInstalledExtension()
	const connect = useConnectExtension()
	const disconnect = useDisconnectExtension()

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

						{!installed && (
							<p className="text-sm text-muted-foreground">
								The extension isn't in the Chrome Web Store yet. Once it's
								installed in Chrome, reload this page to connect it.
							</p>
						)}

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
									variant="outline"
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
