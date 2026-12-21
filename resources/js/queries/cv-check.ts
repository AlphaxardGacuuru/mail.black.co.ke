import { useMutation } from "@tanstack/react-query"
import CvCheckController from "@/actions/App/Http/Controllers/Jobs/CvCheckController"
import Axios from "@/lib/axios"

export type CvCheckReport = {
	againstJob: boolean
	score: number
	verdict: string
	strengths: string[]
	gaps: string[]
	fixes: string[]
	atsIssues: string[]
}

/** The free CV check on the public site; no account needed. */
export function useCvCheck() {
	return useMutation({
		mutationFn: ({ cv, jobAd }: { cv: File; jobAd: string }) => {
			const form = new FormData()
			form.append("cv", cv)
			form.append("jobAd", jobAd)

			return Axios.post<{ message: string; data: CvCheckReport }>(
				CvCheckController.store.url(),
				form
			).then((response) => response.data.data)
		},
	})
}
