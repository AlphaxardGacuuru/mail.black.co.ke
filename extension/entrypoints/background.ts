export default defineBackground(() => {
	// The toolbar button opens the side panel, which does all the work.
	browser.sidePanel
		.setPanelBehavior({ openPanelOnActionClick: true })
		.catch(() => {})
})
