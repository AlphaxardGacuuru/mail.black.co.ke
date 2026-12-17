import * as React from "react"
import { Link as RouterLink } from "@tanstack/react-router"
import { type VariantProps } from "class-variance-authority"

import { linkVariants } from "@/components/ui/link-variants"
import { cn } from "@/lib/utils"
import { buildClientRouteMatcher } from "@/router/page-routes"

type LinkProps = Omit<React.ComponentPropsWithoutRef<"a">, "href"> &
	VariantProps<typeof linkVariants> & {
		href: string
		linkStyle?: React.CSSProperties
		icon?: React.ReactNode
		iconFront?: React.ReactNode
		text?: string
	}

const isClientRoute = buildClientRouteMatcher(
	Object.keys(import.meta.glob("../../pages/**/*.tsx", { eager: false })),
	"../../pages/"
)

const isExternalHref = (href: string): boolean => {
	return (
		/^(?:[a-z][a-z\d+\-.]*:|\/\/)/i.test(href) ||
		href.startsWith("#")
	)
}

const pathnameFromHref = (href: string): string => {
	try {
		return new URL(href, window.location.origin).pathname
	} catch {
		return href.split("?")[0]?.split("#")[0] ?? href
	}
}

const Link = ({
	href,
	linkStyle,
	className,
	icon,
	iconFront,
	text,
	variant = "default",
	size = "default",
	children,
	...props
}: LinkProps) => {
	const routePathname = pathnameFromHref(href)
	const canUseClientNavigation =
		!isExternalHref(href) &&
		props.target !== "_blank" &&
		isClientRoute(routePathname)

	const content = (
		<>
			{icon && <span className="text-inherit">{icon}</span>}

			{text ? (
				<span className="mx-0.5 text-inherit text-nowrap">{text}</span>
			) : (
				children
			)}

			{iconFront && <span className="text-inherit">{iconFront}</span>}
		</>
	)

	const linkClassName =
		variant === "unstyled"
			? className
			: cn(linkVariants({ variant, size, className }))

	if (canUseClientNavigation) {
		return (
			<RouterLink
				to={routePathname as never}
				style={linkStyle}
				className={linkClassName}
				{...props}>
				{content}
			</RouterLink>
		)
	}

	return (
		<a
			href={href}
			style={linkStyle}
			className={linkClassName}
			{...props}>
			{content}
		</a>
	)
}

export { Link, linkVariants }
export default Link
