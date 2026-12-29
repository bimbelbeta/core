/**
 * Named by the job the text does. `hero` and `display` belong to the landing and login pages.
 *
 * - `page`: the one title of a page, 24px (20px in admin)
 * - `section`: a heading between page blocks, or the name on a large list card, 18px (14px in admin)
 * - `card`: the heading inside a card, 16px
 * - `item`: the name of one thing in a list, 15px
 */
export const typographyVariants = {
	hero: {
		element: "h1",
		className: "text-2xl leading-tight font-semibold text-balance min-[400px]:text-3xl sm:text-4xl xl:text-5xl",
		tone: "default",
	},
	display: {
		element: "h1",
		className: "text-3xl leading-tight font-semibold text-balance sm:text-4xl",
		tone: "default",
	},
	page: { element: "h1", className: "text-page-title", tone: "default" },
	section: { element: "h3", className: "text-section-title", tone: "default" },
	card: { element: "h4", className: "text-base leading-normal", tone: "default" },
	item: { element: "h5", className: "text-item-title", tone: "default" },
	metric: { element: "p", className: "text-metric leading-tight", tone: "default" },
	body: { element: "p", className: "text-sm", tone: "default" },
	caption: { element: "p", className: "text-xs", tone: "muted" },
	overline: { element: "p", className: "text-xs font-semibold tracking-wide uppercase", tone: "default" },
} as const;

export type TypographyVariant = keyof typeof typographyVariants;

export const typographyTones = {
	default: "",
	muted: "text-muted-foreground",
	destructive: "text-red-200",
	accent: "text-primary-800",
	primary: "text-primary",
	inverse: "text-neutral-100",
	success: "text-green-800",
	warning: "text-yellow-800",
} as const;

export type TypographyTone = keyof typeof typographyTones;

export const typographyWeights = {
	medium: "font-medium",
	semibold: "font-semibold",
	bold: "font-bold",
} as const;

export type TypographyWeight = keyof typeof typographyWeights;
