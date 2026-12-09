import { type PartProps, renderElement } from "@ui-sdk/react/primitive";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const itemVariants = cva(
	"group/item focus-visible:border-ring focus-visible:ring-ring/50 [a]:hover:bg-accent/50 data-[selected=true]:border-primary data-[selected=true]:bg-primary/5 [button]:hover:bg-muted/50 [label]:hover:bg-muted/50 has-[>button:enabled]:hover:bg-muted/50 flex flex-wrap items-center rounded-md border border-transparent text-sm transition-colors duration-100 outline-none focus-visible:ring-[3px] aria-disabled:opacity-60 [a]:transition-colors",
	{
		variants: {
			variant: {
				default: "bg-transparent",
				outline: "border-border bg-card",
				success: "border-green-200 bg-green-100/40",
				muted: "bg-muted/50",
				destructive: "border-destructive/50 bg-destructive/5",
			},
			size: {
				default: "gap-4 p-4",
				sm: "gap-2.5 px-4 py-3",
				lg: "gap-3 p-4 text-base",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Item({
	className,
	variant = "default",
	size = "default",
	selected,
	render,
	...props
}: Omit<PartProps<"div">, "className"> &
	VariantProps<typeof itemVariants> & { className?: string; selected?: boolean }) {
	return renderElement(
		"div",
		{
			"data-slot": "item",
			"data-variant": variant,
			"data-size": size,
			"data-selected": selected || undefined,
			className: cn(itemVariants({ variant, size, className })),
			...props,
		},
		render,
	);
}

const itemMediaVariants = cva(
	"flex shrink-0 items-center justify-center gap-2 group-has-[[data-slot=item-description]]/item:translate-y-0.5 group-has-[[data-slot=item-description]]/item:self-start [&_svg]:pointer-events-none",
	{
		variants: {
			variant: {
				default: "bg-transparent",
				icon: "bg-muted size-8 rounded-sm border [&_svg:not([class*='size-'])]:size-4",
				image: "size-10 overflow-hidden rounded-sm [&_img]:size-full [&_img]:object-cover",
				destructive:
					"border-destructive/20 bg-destructive/10 size-8 rounded-sm border [&_svg:not([class*='size-'])]:size-4",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

function ItemMedia({
	className,
	variant = "default",
	...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
	return (
		<div
			data-slot="item-media"
			data-variant={variant}
			className={cn(itemMediaVariants({ variant, className }))}
			{...props}
		/>
	);
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="item-content"
			className={cn("flex flex-1 flex-col gap-1 [&+[data-slot=item-content]]:flex-none", className)}
			{...props}
		/>
	);
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="item-title"
			className={cn("flex w-fit items-center gap-2 text-sm leading-snug font-medium", className)}
			{...props}
		/>
	);
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="item-actions" className={cn("flex items-center gap-2", className)} {...props} />;
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="item-header"
			className={cn("flex basis-full items-center justify-between gap-2", className)}
			{...props}
		/>
	);
}

export { Item, ItemActions, ItemContent, ItemHeader, ItemMedia, ItemTitle };
