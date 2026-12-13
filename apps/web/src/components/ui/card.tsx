import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const cardVariants = cva("bg-card border", {
	variants: {
		variant: {
			default: "text-card-foreground flex flex-col gap-6 rounded-xl py-6",
			flush: "text-foreground flex flex-col gap-0 overflow-clip rounded-lg py-0",
			unpadded: "text-foreground rounded-lg",
			panel: "text-card-foreground flex flex-col gap-4 rounded-xl p-4 shadow-xs sm:p-5",
			content: "text-card-foreground rounded-default flex flex-col gap-5 p-4 sm:gap-6 sm:p-5.5",
			subject:
				"text-card-foreground rounded-default hover:border-primary-300 flex flex-col gap-2 border-neutral-200 p-4 transition-colors sm:py-5 sm:pr-4 sm:pl-7",
			greeting: "text-card-foreground flex flex-col gap-4 rounded-xl p-6 sm:p-5",
			tile: "text-card-foreground flex gap-3 rounded-2xl border-transparent p-2.5 shadow-xs transition-shadow hover:shadow-md sm:gap-5 sm:rounded-[20px] sm:py-3 sm:pr-5 sm:pl-3",
			elevated: "text-card-foreground border-primary/50 rounded-sm p-8 shadow-lg",
			auth: "text-foreground flex min-h-[75dvh] flex-col gap-0 overflow-clip rounded-t-3xl rounded-b-none border-x-0 border-b-0 py-0 md:min-h-0 md:rounded-xl md:border",
		},
		tone: {
			default: "",
			muted: "border-neutral-200 bg-neutral-100",
			info: "border-primary-navy-200 bg-primary-navy-50",
			secondary: "border-secondary-300 bg-secondary-100/75",
			success: "border-green-100 bg-green-100/35",
			warning: "border-yellow-300/60 bg-yellow-100/50",
		},
	},
	defaultVariants: {
		variant: "default",
		tone: "default",
	},
});

function Card({ className, variant, tone, ...props }: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
	return <div data-slot="card" className={cn(cardVariants({ variant, tone }), className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-header"
			className={cn(
				"@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
				className,
			)}
			{...props}
		/>
	);
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="card-title" className={cn("leading-none font-semibold", className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="card-content" className={cn("px-6", className)} {...props} />;
}

export { Card, CardContent, CardHeader, CardTitle };
