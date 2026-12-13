import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import BrowserExtensionController from "@/actions/App/Http/Controllers/Settings/BrowserExtensionController"
import Axios from "@/lib/axios"

export type BrowserExtensionState = {
	connected: boolean
	connectedAt: string | null
	lastUsedAt: string | null
}

const QUERY_KEY = ["browser-extension"]

export function useBrowserExtension() {
	return useQuery({
		queryKey: QUERY_KEY,
		queryFn: () =>
			Axios.get<{ data: BrowserExtensionState }>(
				BrowserExtensionController.show.url()
			).then((response) => response.data.data),
	})
}

/**
 * The installed extension's version. Its script on this page
 * (extension/entrypoints/app-bridge.content.ts) marks the document, so a
 * page open before installing needs reloading.
 */
export function useInstalledExtension(): string | null {
	const read = () => document.documentElement.dataset.blackMailExtension ?? null
	const [version, setVersion] = useState(read)

	useEffect(() => {
		const timer = setTimeout(() => setVersion(read()), 500)

		return () => clearTimeout(timer)
	}, [])

	return version
}

/**
 * Hands a message to the extension's script on this page and waits for it
 * to answer.
 */
function tellExtension(message: Record<string, unknown>, answer: string) {
	return new Promise<void>((resolve, reject) => {
		const timer = setTimeout(() => {
			window.removeEventListener("message", listener)
			reject(new Error("The extension didn't answer. Reload this page and try again."))
		}, 3000)

		function listener(event: MessageEvent) {
			if (
				event.source === window &&
				event.data?.source === "black-mail-extension" &&
				event.data.type === answer
			) {
				clearTimeout(timer)
				window.removeEventListener("message", listener)
				resolve()
			}
		}

		window.addEventListener("message", listener)
		window.postMessage({ source: "black-mail", ...message }, location.origin)
	})
}

export function useConnectExtension() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async () => {
			const { data } = await Axios.post<{ message: string; token: string }>(
				BrowserExtensionController.store.url()
			)

			await tellExtension({ type: "connect", token: data.token }, "connected")

			return data
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
	})
}

export function useDisconnectExtension() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async () => {
			const { data } = await Axios.delete<{ message: string }>(
				BrowserExtensionController.destroy.url()
			)

			// The token is revoked either way; an extension that isn't
			// installed here forgets it the next time Black Mail turns it away.
			await tellExtension({ type: "disconnect" }, "disconnected").catch(() => {})

			return data
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
	})
}
