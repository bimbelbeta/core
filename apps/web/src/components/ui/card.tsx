import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/** Page-level cards share one radius (`rounded-xl`); variants nested inside another card use `rounded-lg`. */
const cardVariants = cva("bg-card text-card-foreground rounded-xl border", {
	variants: {
		variant: {
			panel: "flex flex-col gap-4 p-4 shadow-xs sm:p-5",
			section: "flex flex-col gap-4 px-5 py-5 shadow-xs sm:gap-6 sm:px-7 sm:py-6.5",
			content: "flex flex-col gap-5 p-4 shadow-xs sm:gap-6 sm:p-5.5",
			subject: "hover:border-primary-300 flex flex-col gap-2 p-4 shadow-xs transition-colors sm:py-5 sm:pr-4 sm:pl-7",
			greeting: "flex flex-col gap-4 p-6 shadow-xs sm:p-5",
			tile: "flex gap-3 border-transparent p-2.5 shadow-xs transition-shadow hover:shadow-md sm:gap-5 sm:py-3 sm:pr-5 sm:pl-3",
			stat: "flex min-w-0 flex-col gap-1.5 p-3.5 shadow-xs sm:p-5",
			flush: "overflow-clip shadow-xs",
			list: "text-meta flex flex-col gap-2 rounded-lg p-3",
			row: "flex items-center gap-3 rounded-lg px-4 py-3.5 text-sm",
			inset: "rounded-lg p-3.5",
			auth: "text-foreground flex min-h-[75dvh] flex-col gap-0 overflow-clip rounded-t-3xl rounded-b-none border-x-0 border-b-0 py-0 md:min-h-0 md:rounded-xl md:border",
		},
		tone: {
			default: "",
			muted: "border-neutral-200 bg-neutral-100",
			disabled: "border-neutral-300 bg-neutral-200/60",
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
