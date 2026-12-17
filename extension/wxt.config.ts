import tailwindcss from "@tailwindcss/vite"
import { resolve } from "node:path"
import { defineConfig } from "wxt"
import { appUrl } from "./utils/app"

export default defineConfig({
	modules: ["@wxt-dev/module-react"],
	// The side panel uses the app's own Button and link styles.
	alias: {
		"@app": resolve(__dirname, "../resources/js"),
	},
	vite: () => ({
		plugins: [tailwindcss()],
		// The app's files would otherwise pick these up from the app's
		// node_modules, giving the panel two copies of React.
		resolve: {
			dedupe: [
				"react",
				"react-dom",
				"@radix-ui/react-slot",
				"class-variance-authority",
				"clsx",
				"tailwind-merge",
			],
		},
	}),
	manifest: ({ mode }) => ({
		name: "Black Mail Job Applications",
		description:
			"Fills in job application forms with your answers from Black Mail. You check the form and press Submit.",
		permissions: ["storage", "sidePanel", "scripting", "activeTab"],
		// Only Black Mail itself up front. Job sites are asked for when the
		// user first reads a form, since forms can be on any site.
		host_permissions: [`${appUrl(mode)}/*`],
		optional_host_permissions: ["https://*/*", "http://*/*"],
		action: {
			default_title: "Black Mail Job Applications",
		},
	}),
})
