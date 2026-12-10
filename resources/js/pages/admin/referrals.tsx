import { Trophy, UserPlus, Users } from "lucide-react"
import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import AdminStatCard from "@/components/admin/AdminStatCard"
import Heading from "@/components/heading"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/ui/data-table"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useInitials } from "@/hooks/use-initials"
import { Head } from "@/lib/spa"
import {
	type AdminReferral,
	type AdminReferralLeaderboardEntry,
	useAdminRecentReferrals,
	useAdminReferrals,
} from "@/queries/admin"

function referralColumns(startIndex: number): ColumnDef<AdminReferral>[] {
	return [
		{
			id: "number",
			header: "#",
			enableSorting: false,
			cell: ({ row }) => startIndex + row.index + 1,
			meta: { className: "w-12 text-muted-foreground" },
		},
		{
			accessorKey: "referrerName",
			header: "Referred by",
			cell: ({ row }) => row.original.referrerName ?? "Deleted account",
		},
		{
			accessorKey: "referredName",
			header: "New user",
			cell: ({ row }) => row.original.referredName ?? "Deleted account",
		},
		{
			accessorKey: "createdAt",
			header: "Signed up",
			cell: ({ row }) => new Date(row.original.createdAt).toLocaleString(),
		},
	]
}

function Leaderboard({
	entries,
}: {
	entries: AdminReferralLeaderboardEntry[]
}) {
	const getInitials = useInitials()

	if (entries.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				No one has referred a friend yet.
			</p>
		)
	}

	return (
		<ol className="space-y-3">
			{entries.map((entry) => (
				<li
					key={entry.userId}
					className="flex items-center gap-3">
					<Avatar className="size-8 shrink-0">
						<AvatarImage
							src={entry.avatar ?? undefined}
							alt={entry.name}
						/>
						<AvatarFallback>{getInitials(entry.name)}</AvatarFallback>
					</Avatar>
					<span className="min-w-0 flex-1 truncate text-sm font-medium">
						{entry.name}
					</span>
					<span className="shrink-0 text-sm tabular-nums text-muted-foreground">
						{entry.referralsCount}{" "}
						{entry.referralsCount === 1 ? "referral" : "referrals"}
					</span>
				</li>
			))}
		</ol>
	)
}

export default function AdminReferrals() {
	const { data, isLoading } = useAdminReferrals()
	const [page, setPage] = useState(1)
	const [perPage, setPerPage] = useState(20)
	const [search, setSearch] = useState({ referrer: "", referred: "" })
	const { data: recent } = useAdminRecentReferrals(page, perPage, search)

	function updateSearch(field: keyof typeof search, value: string) {
		setSearch((current) => ({ ...current, [field]: value }))
		setPage(1)
	}

	const isSearching = search.referrer !== "" || search.referred !== ""

	return (
		<>
			<Head title="Referrals" />

			<div className="space-y-6">
				<Heading
					variant="small"
					title="Referrals"
					description="See who's bringing in new users"
				/>

				{isLoading || !data ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						{Array.from({ length: 2 }).map((_, index) => (
							<Skeleton
								key={index}
								className="h-20"
							/>
						))}
					</div>
				) : (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<AdminStatCard
							label={isSearching ? "Matching referrals" : "Total referrals"}
							value={
								isSearching
									? (recent?.meta.total ?? data.totalReferrals)
									: data.totalReferrals
							}
							icon={UserPlus}
							tone="success"
						/>
						<AdminStatCard
							label="Users who've referred someone"
							value={data.totalReferrers}
							icon={Users}
						/>
					</div>
				)}

				<Card>
					<CardHeader className="pb-4">
						<CardTitle className="flex items-center gap-2">
							<Trophy className="size-4" />
							Top referrers
						</CardTitle>
					</CardHeader>
					<CardContent>
						<Leaderboard entries={data?.leaderboard ?? []} />
					</CardContent>
				</Card>

				<Card className="overflow-hidden">
					<CardHeader className="space-y-4 pb-4">
						<CardTitle>All referrals</CardTitle>
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							{/* Referrer Start */}
							<Input
								label="Referrer name or email"
								value={search.referrer}
								onChange={(event) =>
									updateSearch("referrer", event.target.value)
								}
							/>
							{/* Referrer End */}
							{/* Referred User Start */}
							<Input
								label="Referred user name or email"
								value={search.referred}
								onChange={(event) =>
									updateSearch("referred", event.target.value)
								}
							/>
							{/* Referred User End */}
						</div>
					</CardHeader>
					<CardContent>
						<DataTable
							columns={referralColumns(
								((recent?.meta.current_page ?? 1) - 1) * perPage
							)}
							data={recent?.data ?? []}
							emptyMessage={
								isSearching
									? "No referrals match your search"
									: "No referrals yet"
							}
							pagination={{
								currentPage: recent?.meta.current_page ?? 1,
								lastPage: recent?.meta.last_page ?? 1,
								total: recent?.meta.total ?? 0,
								pageSize: perPage,
								onPageChange: setPage,
								onPageSizeChange: (size) => {
									setPerPage(size)
									setPage(1)
								},
							}}
						/>
					</CardContent>
				</Card>
			</div>
		</>
	)
}
