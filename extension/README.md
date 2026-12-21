# Black Mail Job Applications (browser extension)

Fills in employers' application forms in the user's own browser, for the
"Apply yourself" jobs: the side panel reads the form on the tab, Black Mail
suggests the answers (the same ones the server's headless browser would),
the extension fills them in and attaches the CV, and the user presses the
site's Submit button. Built with [WXT](https://wxt.dev).

The form reader is shared with the server: `resources/browser/fields.mjs`.

## Running it locally

Build on the host (not in Sail); `node_modules` here is the host's.

```bash
cd extension
npm install
npm run dev          # opens a Chrome with the extension loaded, reloads on save
npm run build:local  # or: build once into .output/chrome-mv3-dev
```

Development builds talk to the app under Sail (`http://localhost:8160`);
`npm run build` talks to https://mail.black.co.ke.

To load a build into your own Chrome: open `chrome://extensions`, turn on
Developer mode, choose **Load unpacked** and pick `.output/chrome-mv3-dev`
(or `.output/chrome-mv3`). After rebuilding, press the reload icon on the
extension's card.

Then open **Settings → Browser extension** in Black Mail and press
**Connect**, which hands the extension a token of its own.

## For the Chrome Web Store

`npm run zip` makes the upload in `.output/`. The listing copy, permission
justifications and images are in [STORE_LISTING.md](STORE_LISTING.md) and
`store/`.

Privacy policy (for the store listing's privacy field):
https://mail.black.co.ke/privacy (the "Browser extension" section is at
https://mail.black.co.ke/privacy#extension).
