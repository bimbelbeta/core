import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const indexMarkerVariants = cva("flex shrink-0 items-center justify-center tabular-nums", {
	variants: {
		variant: {
			box: "size-10 rounded-md border bg-white text-xl font-bold",
			"box-responsive": "size-8 rounded-md border bg-white text-xs font-bold sm:size-10 sm:text-xl",
			dot: "size-7 rounded-full text-xs font-medium",
		},
		tone: {
			default: "",
			correct: "border-green-200 text-green-200",
			wrong: "border-red-200 text-red-200",
		},
	},
	compoundVariants: [
		{ variant: ["box", "box-responsive"], tone: "default", className: "border-input text-neutral-1000" },
		{ variant: "dot", tone: "default", className: "bg-primary-100 text-primary-800" },
	],
	defaultVariants: {
		variant: "box",
		tone: "default",
	},
});

/** The number that leads a row in a list: a box for questions and materials, a dot for subtests. */
function IndexMarker({
	className,
	variant,
	tone,
	...props
}: ComponentProps<"span"> & VariantProps<typeof indexMarkerVariants>) {
	return <span data-slot="index-marker" className={cn(indexMarkerVariants({ variant, tone }), className)} {...props} />;
}

export { IndexMarker };
