/**
 * Reading and filling in the form on the user's tab. The reader is the one
 * the server's headless browser uses (resources/browser/fields.mjs), so a
 * form gets the same question keys either way.
 *
 * Functions handed to executeScript run inside the page, so like collect()
 * they can only use what's defined within them.
 */

import { CONFIRMATION } from "../../resources/browser/adapters/generic.mjs"
import { collect } from "../../resources/browser/fields.mjs"
import type { FormFile } from "./api"
import type { FormField, ReadField } from "./types"

const JOB_SITES = ["https://*/*", "http://*/*"]

export type FoundForm = {
	tabId: number
	frameId: number
	url: string
	fields: ReadField[]
	signIn: boolean
}

/** Whether the user has let the extension read forms on job sites. */
export function canReadJobSites(): Promise<boolean> {
	return browser.permissions.contains({ origins: JOB_SITES })
}

/**
 * Asks once to read forms on job sites. Must be the first thing a click
 * does, before anything is awaited.
 */
export function allowJobSites(): Promise<boolean> {
	return browser.permissions.request({ origins: JOB_SITES })
}

export async function currentTab() {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true })

	return tab
}

/**
 * The form on the tab: the frame with the most questions, since forms
 * from job-board systems often sit in a frame inside the employer's page.
 */
export async function findForm(tabId: number): Promise<FoundForm | null> {
	const target = { tabId, allFrames: true }
	const [read, info] = await Promise.all([
		browser.scripting.executeScript({ target, func: collect }),
		browser.scripting.executeScript({ target, func: frameInfo }),
	])

	const frames = read
		.map((result) => {
			const fields = ((result.result ?? []) as ReadField[]).map((field) => ({
				...field,
				label: field.label.replace(/^\s*\*\s*|\s*\*\s*$/g, "").slice(0, 500),
			}))
			const about = info.find((frame) => frame.frameId === result.frameId)
				?.result as ReturnType<typeof frameInfo> | undefined

			return {
				tabId,
				frameId: result.frameId,
				url: about?.url ?? "",
				signIn: about?.signIn ?? false,
				fields,
				questions: fields.filter(
					(field) => !["file", "checkbox", "radio"].includes(field.type)
				).length,
			}
		})
		.filter((frame) => frame.fields.length > 0 && /^https?:/.test(frame.url))
		.sort((a, b) => b.questions - a.questions)

	const [best] = frames

	if (!best) {
		return null
	}

	return {
		tabId,
		frameId: best.frameId,
		url: best.url,
		fields: best.fields,
		signIn: best.signIn,
	}
}

function frameInfo() {
	return {
		url: location.href,
		signIn: [...document.querySelectorAll("input[type=password]")].some(
			(input) => input.getClientRects().length > 0
		),
	}
}

/**
 * Fills the answers into the form. Returns the questions it couldn't
 * fill, for the user to do on the page.
 */
export async function fillForm(
	form: FoundForm,
	fields: FormField[],
	answers: Record<string, string>,
	files: Record<string, FormFile>
): Promise<string[]> {
	const target = { tabId: form.tabId, frameIds: [form.frameId] }

	// Reading tags each field with its key again, in case the page has
	// redrawn the form since.
	await browser.scripting.executeScript({ target, func: collect })

	const [result] = await browser.scripting.executeScript({
		target,
		func: fillPage,
		args: [
			fields.map(({ key, type, label, options }) => ({
				key,
				type,
				label,
				options,
			})),
			answers,
			files,
		],
	})

	return (result?.result as string[] | undefined) ?? []
}

async function fillPage(
	fields: Pick<FormField, "key" | "type" | "label" | "options">[],
	answers: Record<string, string>,
	files: Record<string, FormFile>
): Promise<string[]> {
	const TRUE_WORDS = /^(yes|true|on|agree|checked|1|i agree|i accept|accept)$/i
	const normalise = (value: string) =>
		String(value).toLowerCase().replace(/\s+/g, " ").trim()
	const same = (a: string, b: string) => normalise(a) === normalise(b)
	const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
	const find = (key: string) =>
		document.querySelector<HTMLElement>(`[data-bm-key="${CSS.escape(key)}"]`)
	const listedOptions = () =>
		[
			...document.querySelectorAll<HTMLElement>(
				"[role=option], [role=menuitem], [role=menuitemradio]"
			),
		].filter((option) => option.getClientRects().length > 0)

	// Sites built with React and the like only notice a value set the way
	// typing sets it: through the element's own value setter, then events.
	const setValue = (
		element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
		value: string
	) => {
		Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")
			?.set?.call(element, value)
		element.dispatchEvent(new Event("input", { bubbles: true }))
		element.dispatchEvent(new Event("change", { bubbles: true }))
		element.dispatchEvent(new FocusEvent("blur"))
	}

	const fill = async (
		field: (typeof fields)[number],
		answer: string
	): Promise<void> => {
		const element = find(field.key)

		if (field.type === "radio") {
			const index = field.options.findIndex((option) => same(option, answer))
			const choice = find(`${field.key}::${index}`) as HTMLInputElement | null

			if (!choice) {
				throw new Error(`"${answer}" isn't one of the choices`)
			}

			if (!choice.checked) {
				choice.click()
			}

			return
		}

		if (!element) {
			throw new Error("it's no longer on the page")
		}

		switch (field.type) {
			case "file": {
				const file = files[answer]

				if (!file) {
					return
				}

				const bytes = Uint8Array.from(atob(file.base64), (char) =>
					char.charCodeAt(0)
				)
				const upload = new DataTransfer()

				upload.items.add(new File([bytes], file.name, { type: file.type }))
				;(element as HTMLInputElement).files = upload.files
				element.dispatchEvent(new Event("input", { bubbles: true }))
				element.dispatchEvent(new Event("change", { bubbles: true }))

				return
			}

			case "checkbox":
				if (TRUE_WORDS.test(answer.trim()) && !(element as HTMLInputElement).checked) {
					element.click()
				}

				return

			case "select": {
				const select = element as HTMLSelectElement
				const option = [...select.options].find(
					(choice) => same(choice.text, answer) || same(choice.value, answer)
				)

				if (!option) {
					throw new Error(`"${answer}" isn't one of the choices`)
				}

				setValue(select, option.value)

				return
			}

			case "dropdown": {
				element.click()
				await wait(400)

				const option = listedOptions().find((choice) =>
					same(choice.innerText, answer)
				)

				if (!option) {
					element.dispatchEvent(
						new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
					)

					throw new Error(`"${answer}" isn't one of the choices`)
				}

				option.click()

				return
			}

			case "combobox": {
				element.focus()
				setValue(element as HTMLInputElement, answer)
				await wait(600)

				const option = listedOptions().find((choice) =>
					normalise(choice.innerText).includes(normalise(answer))
				)

				if (option) {
					option.click()
				} else {
					element.dispatchEvent(
						new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
					)
				}

				return
			}

			default:
				setValue(element as HTMLInputElement, answer)
		}
	}

	const problems: string[] = []

	for (const field of fields) {
		const answer = answers[field.key]

		if (answer === undefined || answer === null || String(answer).trim() === "") {
			continue
		}

		try {
			await fill(field, String(answer))
		} catch (error) {
			problems.push(`${field.label || field.key}: ${(error as Error).message}`)
		}
	}

	return problems
}

/**
 * Whether the tab shows the employer's thank-you message, as the server's
 * browser judges it (resources/browser/adapters/generic.mjs), with the
 * form gone: many forms thank the reader for their interest above the
 * questions.
 */
export async function looksSubmitted(tabId: number): Promise<boolean> {
	const results = await browser.scripting
		.executeScript({
			target: { tabId, allFrames: true },
			func: (pattern: string) => ({
				thanked:
					new RegExp(pattern, "i").test(document.body?.innerText ?? "") ||
					/thank|success|confirm/i.test(location.href),
				formShown: [...document.querySelectorAll("[data-bm-key]")].some(
					(element) =>
						(element as HTMLInputElement).type !== "file" &&
						element.getClientRects().length > 0
				),
			}),
			args: [CONFIRMATION.source],
		})
		.catch(() => [])

	const frames = results.map((result) => result.result)

	return (
		frames.some((frame) => frame?.thanked) &&
		!frames.some((frame) => frame?.formShown)
	)
}
