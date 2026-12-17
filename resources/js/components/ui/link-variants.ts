import { cva } from "class-variance-authority"

// Kept apart from link.tsx, which needs the app's router, so the browser
// extension can style its links the same way.
export const linkVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,box-shadow,background-color,border-color] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] no-underline capitalize",
	{
		variants: {
			variant: {
				default: "bg-light/10 text-light hover:bg-light/15",
				solid:
					"bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
				outline:
					"border border-primary text-primary shadow-xs hover:bg-accent hover:bg-primary hover:text-white",
				ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
				muted:
					"text-muted-foreground hover:text-foreground hover:underline underline-offset-4",
				text: "text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500",
				unstyled: "",
			},
			size: {
				default: "h-9 px-4 py-2 has-[>svg]:px-3",
				sm: "h-8 rounded-md px-3 has-[>svg]:px-2.5",
				lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
				icon: "size-9",
				none: "",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	}
)
