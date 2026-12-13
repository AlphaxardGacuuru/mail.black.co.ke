/**
 * The token Black Mail's settings page hands the extension when the user
 * connects it (see entrypoints/app-bridge.content.ts).
 */
export const token = storage.defineItem<string | null>("local:token", {
	fallback: null,
})
