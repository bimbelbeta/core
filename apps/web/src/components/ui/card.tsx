import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const cardVariants = cva("bg-card border", {
	variants: {
		variant: {
			default: "text-card-foreground flex flex-col gap-6 rounded-xl py-6",
			flush: "text-foreground flex flex-col gap-0 overflow-clip rounded-lg py-0",
			unpadded: "text-foreground rounded-lg",
			panel: "text-card-foreground flex flex-col gap-4 rounded-xl p-4 sm:p-5",
			elevated: "text-card-foreground border-primary/50 rounded-sm p-8 shadow-lg",
			auth: "text-foreground flex min-h-[75dvh] flex-col gap-0 overflow-clip rounded-t-3xl rounded-b-none border-x-0 border-b-0 py-0 md:min-h-0 md:rounded-xl md:border",
		},
		tone: {
			default: "",
			muted: "border-neutral-200 bg-neutral-100",
			info: "border-primary-navy-200 bg-primary-navy-50",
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

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="card-description" className={cn("text-muted-foreground text-sm", className)} {...props} />;
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="card-action"
			className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
			{...props}
		/>
	);
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="card-content" className={cn("px-6", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div data-slot="card-footer" className={cn("flex items-center px-6 [.border-t]:pt-6", className)} {...props} />
	);
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
