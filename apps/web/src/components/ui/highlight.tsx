import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const highlightVariants = cva("inline-block", {
	variants: {
		variant: {
			primary: "text-primary-300",
			"primary-dark": "text-primary-900",
			secondary: "text-secondary-700",
			"secondary-light": "text-secondary-200",
			blue: "text-primary-700",
			darkBlue: "text-primary-800",
		},
		weight: {
			normal: "font-normal",
			semibold: "font-semibold",
			bold: "font-bold",
		},
	},
	defaultVariants: {
		variant: "primary",
		weight: "normal",
	},
});

function Highlight({
	className,
	variant,
	weight,
	...props
}: ComponentProps<"span"> & VariantProps<typeof highlightVariants>) {
	return <span className={cn(highlightVariants({ variant, weight }), className)} {...props} />;
}

export { Highlight };
