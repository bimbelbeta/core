import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Page-level cards share one radius (`rounded-xl`) and one inset (`p-4 sm:p-5`), so stacked cards line up on the same
 * left edge. Variants nested inside another card use `rounded-lg`.
 */
const cardVariants = cva("bg-card text-card-foreground rounded-xl border", {
	variants: {
		variant: {
			panel: "flex flex-col gap-4 p-4 shadow-xs sm:p-5",
			subject:
				"hover:border-primary-300 transition-press flex flex-col gap-2 p-4 shadow-xs duration-150 ease-(--ease-out) sm:p-5",
			tile: "flex gap-3 border-transparent p-3 shadow-xs transition-shadow duration-150 ease-(--ease-out) hover:shadow-md sm:gap-5 sm:pr-5",
			stat: "transition-press flex min-w-0 flex-col gap-1.5 p-3 shadow-xs duration-150 ease-(--ease-out) sm:p-5 [a&]:active:scale-99",
			flush: "overflow-clip shadow-xs",
			list: "text-meta flex flex-col gap-2 rounded-lg p-3",
			row: "flex items-center gap-3 rounded-lg px-4 py-3 text-sm",
			inset: "rounded-lg p-4",
			auth: "text-foreground flex min-h-[75dvh] flex-col gap-0 overflow-clip rounded-t-2xl rounded-b-none border-x-0 border-b-0 py-0 md:min-h-0 md:rounded-xl md:border",
		},
		tone: {
			default: "",
			muted: "bg-neutral-100",
			disabled: "border-input bg-neutral-200/60",
			info: "border-primary-navy-200 bg-primary-navy-50",
			primary: "border-primary-200 bg-primary-100",
			accent: "border-primary-600 bg-primary-100",
			secondary: "border-secondary-300 bg-secondary-100/75",
			active: "border-secondary-700",
		},
	},
	defaultVariants: {
		variant: "panel",
		tone: "default",
	},
});

function Card({
	className,
	variant,
	tone,
	render,
	...props
}: Omit<PartProps<"div">, "className"> & VariantProps<typeof cardVariants> & { className?: string }) {
	return renderElement(
		"div",
		{ "data-slot": "card", className: cn(cardVariants({ variant, tone }), className), ...props },
		render,
	);
}

export { Card };
