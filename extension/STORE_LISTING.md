# Chrome Web Store listing

Everything the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole)
asks for, ready to paste. Images are in `store/` (regenerate them if the
screenshots in `public/img/landing` change).

## Before you submit

1. Register as a Chrome Web Store developer (a one-off US$5 fee) and verify
   the contact email.
2. Build the upload: `npm run zip` makes `.output/black-mail-extension-<version>-chrome.zip`.
   Bump `version` in `package.json` for every later upload; the store
   rejects a version it has seen.
3. Create a demo Black Mail account with a CV uploaded and at least one job
   under Self Apply, for the reviewers (see "Test instructions" below).
4. Create the item, upload the zip, and fill in the tabs below.

## Store listing tab

**Name** (from the manifest): Black Mail Job Applications

**Summary** (from the manifest, 132 characters at most):
Fills in job application forms with your answers from Black Mail. You check the form and press Submit.

**Description:**

```
Applying for jobs on company websites means typing the same name, phone number, experience and cover letter into form after form. Black Mail Job Applications does it for you.

Open the side panel on any employer's application form and the extension:

• reads the form's questions
• fills in your answers from your Black Mail profile
• writes the answers that need writing for this job, like "Why do you want to work here?"
• attaches your CV and, when the form asks for one, a cover letter written for the job
• remembers the answers you type, so the same question fills itself on the next form

Every answer is marked: filled from your profile, written for this job (check it), or needing you. Nothing is sent until you check the form and press the site's own Submit button.

HOW IT WORKS
Black Mail finds jobs that fit your CV every day. Jobs you apply to by email are sent for you; jobs that need a form on the employer's site wait under Self Apply. Open one, open its form, and the extension fills it in.

YOU NEED
A free Black Mail account (https://mail.black.co.ke) with your CV uploaded. Connect the extension from Settings → Browser extension.

PRIVACY
The extension only reads the tab you open it on, when you use it. It does not track your browsing. Form questions are sent to Black Mail to suggest answers; nothing is sold or used for advertising. Full policy: https://mail.black.co.ke/privacy#extension
```

**Category:** Productivity → Workflow & Planning

**Language:** English

**Graphics:**

| Field | File |
|---|---|
| Store icon (128×128) | `public/icon/128.png` |
| Screenshots (1280×800) | `store/screenshot-1.png`, `store/screenshot-2.png`, `store/screenshot-3.png` |
| Small promo tile (440×280) | `store/promo-small.png` |
| Marquee promo tile (1400×560, optional) | `store/promo-marquee.png` |

**Official URL / homepage:** https://mail.black.co.ke

**Support URL:** https://mail.black.co.ke (or `mailto:al@mail.black.co.ke`)

## Privacy tab

**Single purpose:**

```
Fills in job application forms on employers' websites with the user's answers, CV and cover letter from their Black Mail account, for the user to review and submit.
```

**Permission justifications:**

| Permission | Justification |
|---|---|
| `storage` | Keeps the token that connects the extension to the user's Black Mail account, created when they press Connect in Black Mail's settings. |
| `sidePanel` | The extension's interface is a side panel, shown next to the application form the user is filling in. |
| `scripting` | Reads the questions on the application form in the current tab and fills in the answers the user approved. Only runs when the user presses "Read this form" or "Fill in the form" in the side panel. |
| `activeTab` | Works on the tab the user opened the side panel on, and only that tab. |
| Host permission `https://mail.black.co.ke/*` | Black Mail's own site: the extension talks to its API for the user's answers and files, and a small script lets the settings page hand the extension its connection token. |
| Optional host permissions `https://*/*`, `http://*/*` | Employers' application forms can be on any website, so the extension can't list them in advance. Access is requested only when the user first reads a form, and is optional. |

**Remote code:** No, I am not using remote code.

**Data usage** (tick these):

- Personally identifiable information: the answers filled into forms (name, email, phone and the like) come from the user's Black Mail profile.
- Authentication information: the token connecting the extension to the user's account.
- Website content: the questions on the application form the user opens it on.

Then tick all three certifications: no selling of data, no use unrelated to
the single purpose, no use for creditworthiness or lending.

**Privacy policy URL:** https://mail.black.co.ke/privacy#extension

## Distribution tab

**Visibility:** Public, so people can find it by searching the store.

**Regions:** All regions.

## Test instructions (Account tab → Test instructions)

Reviewers can't test without an account. Paste something like this, with the
demo account's details:

```
1. Sign in at https://mail.black.co.ke with: <demo email> / <demo password>
2. Go to Settings → Browser extension and press Connect.
3. Go to Jobs → Self Apply, open a job and press "Open the job" to go to its application form.
4. Open the extension's side panel on that tab, pick the job, press "Read this form", then "Fill in the form".
The form is filled in; the reviewer does not need to submit it.
```

## Expect

- Review takes a few days. The optional access to all websites usually means
  a closer review, which is why the justification above is detailed.
- Once it's published, swap the zip download on Settings → Browser extension
  for the store link, so people get updates automatically.
