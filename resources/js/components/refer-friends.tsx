import { Share2 } from "lucide-react"
import Heading from "@/components/heading"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApp } from "@/contexts/AppContext"
import { useClipboard } from "@/hooks/use-clipboard"
import toast from "@/lib/toast"

export default function ReferFriends() {
	const { auth } = useApp()
	const [, copy] = useClipboard()

	if (!auth?.id) {
		return null
	}

	const referralLink = `${window.location.origin}/register?ref=${auth.id}`
	const referralsCount = auth.referralsCount ?? 0

	async function handleShare() {
		if (navigator.share) {
			try {
				await navigator.share({
					title: "Black Mail",
					text: "Get your own email address and job search on Black Mail!",
					url: referralLink,
				})
			} catch {
				// The user closed the share sheet, nothing to do.
			}
			return
		}

		if (await copy(referralLink)) {
			toast.success("Referral Link Copied")
		} else {
			toast.error("Couldn't copy the link")
		}
	}

	return (
		<div className="space-y-4">
			<Heading
				variant="small"
				title="Refer friends"
				description={
					referralsCount > 0
						? `You've referred ${referralsCount} ${referralsCount === 1 ? "friend" : "friends"} so far. Keep it up!`
						: "Share your link with friends who'd like their own email address."
				}
			/>
			<div className="flex flex-wrap items-center gap-2">
				{/* Referral Link Start */}
				<Input
					readOnly
					label="Your referral link"
					value={referralLink}
					className="min-w-0 flex-1"
				/>
				{/* Referral Link End */}
				<Button
					type="button"
					onClick={handleShare}
					className="w-full">
					<Share2 className="size-4" />
					Share
				</Button>
			</div>
		</div>
	)
}
