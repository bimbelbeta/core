import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums transition-[color,box-shadow] duration-150 ease-(--ease-out) focus-visible:ring-[3px] [&>svg]:pointer-events-none [&>svg]:size-3",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90 border-transparent",
				secondary: "bg-muted text-foreground/80 [a&]:hover:bg-muted/80 border-transparent",
				destructive:
					"bg-destructive focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90 border-transparent text-white",
				outline: "text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground bg-white",
				info: "border-primary-navy-200 bg-primary-navy-50 text-primary-navy-800 [a&]:hover:bg-primary-navy-50/80",
				warning: "border-yellow-300/60 bg-yellow-100/50 text-yellow-800 [a&]:hover:bg-yellow-100/80",
				success: "border-green-100 bg-green-100/35 text-green-800 [a&]:hover:bg-green-100/60",
				danger: "border-red-200 bg-red-100/40 text-red-800 [a&]:hover:bg-red-100/60",
				accent: "bg-secondary-100/50 text-secondary-800 border-transparent",
				highlight: "text-foreground border-transparent bg-yellow-500",
				navy: "bg-primary-900 rounded-md border-transparent px-2.5 py-1 font-normal text-white",
			},
			size: {
				default: "",
				lg: "h-8 gap-2 rounded-md text-[0.8125rem]",
				xl: "h-10 gap-2 rounded-md text-sm",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Badge({
	className,
	variant,
	size,
	render,
	...props
}: Omit<PartProps<"span">, "className"> & VariantProps<typeof badgeVariants> & { className?: string }) {
	return renderElement(
		"span",
		{ "data-slot": "badge", className: cn(badgeVariants({ variant, size }), className), ...props },
		render,
	);
}

export { Badge };
