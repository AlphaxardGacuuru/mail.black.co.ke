import type { VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { linkVariants } from "@app/components/ui/link-variants"
import { cn } from "@/lib/utils"

/** The app's Link without its router: from the side panel, links open in a new tab. */
export default function Link({
	className,
	variant,
	size,
	...props
}: ComponentProps<"a"> & VariantProps<typeof linkVariants>) {
	return (
		<a
			target="_blank"
			rel="noreferrer"
			className={cn(linkVariants({ variant, size, className }))}
			{...props}
		/>
	)
}
