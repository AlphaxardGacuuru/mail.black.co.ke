import { useEffect, useState } from "react"
import Connect from "@/components/Connect"
import JobForm from "@/components/JobForm"
import JobList from "@/components/JobList"
import { token } from "@/utils/connection"
import type { JobApplication } from "@/utils/types"

export default function App() {
	const [connected, setConnected] = useState<boolean | null>(null)
	const [job, setJob] = useState<JobApplication | null>(null)
	const [notice, setNotice] = useState<string | null>(null)

	useEffect(() => {
		token.getValue().then((value) => setConnected(!!value))

		return token.watch((value) => setConnected(!!value))
	}, [])

	if (connected === null) {
		return null
	}

	if (!connected) {
		return <Connect />
	}

	if (job) {
		return (
			<JobForm
				application={job}
				onBack={() => setJob(null)}
				onSubmitted={() => {
					setJob(null)
					setNotice("Marked As Applied")
				}}
			/>
		)
	}

	return (
		<JobList
			notice={notice}
			onOpen={(application) => {
				setNotice(null)
				setJob(application)
			}}
		/>
	)
}
