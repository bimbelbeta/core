import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const itemVariants = cva(
	"group/item focus-visible:border-ring focus-visible:ring-ring/50 [a]:hover:bg-accent/50 data-[selected=true]:border-primary data-[selected=true]:bg-primary/5 not-data-[locked=true]:[button]:hover:bg-muted/50 not-data-[locked=true]:[label]:hover:bg-muted/50 has-[>button:enabled]:hover:bg-muted/50 data-[selected=true]:has-[>button:enabled]:hover:bg-primary/5 transition-press flex flex-wrap items-center rounded-md border border-transparent text-sm duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] has-[>[data-slot=checkbox]]:duration-100 has-[>[data-slot=checkbox]]:active:scale-99 aria-disabled:opacity-60 data-[slot=radio]:duration-100 data-[slot=radio]:active:scale-99 motion-reduce:transition-none",
	{
		variants: {
			variant: {
				default: "bg-transparent",
				outline: "border-border bg-card",
				success: "border-green-200 bg-green-100/40",
				missed: "border-dashed border-green-200 bg-green-100/25",
				warning: "border-yellow-300/60 bg-yellow-100/20",
				muted: "bg-muted/50 [a]:hover:bg-neutral-200/60",
				destructive: "border-destructive/50 bg-destructive/5",
			},
			size: {
				default: "gap-4 p-4",
				sm: "gap-2.5 px-4 py-3",
				lg: "gap-3 p-4 text-base",
			},
			locked: {
				true: "cursor-default has-[>[data-slot=checkbox]]:active:scale-100 aria-disabled:opacity-100 data-disabled:opacity-100 data-[slot=radio]:active:scale-100",
				false: "",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
			locked: false,
		},
	},
);

function Item({
	className,
	variant = "default",
	size = "default",
	selected,
	locked,
	render,
	...props
}: Omit<PartProps<"div">, "className"> &
	VariantProps<typeof itemVariants> & { className?: string; selected?: boolean; locked?: boolean }) {
	return renderElement(
		"div",
		{
			"data-slot": "item",
			"data-variant": variant,
			"data-size": size,
			"data-selected": selected || undefined,
			"data-locked": locked || undefined,
			className: cn(itemVariants({ variant, size, locked, className })),
			...props,
		},
		render,
	);
}

function ItemContent({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			data-slot="item-content"
			className={cn("flex min-w-0 flex-1 flex-col gap-1 [&+[data-slot=item-content]]:flex-none", className)}
			{...props}
		/>
	);
}

function ItemTitle({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			data-slot="item-title"
			className={cn("flex w-fit max-w-full min-w-0 items-center gap-2 text-sm leading-snug font-medium", className)}
			{...props}
		/>
	);
}

function ItemActions({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="item-actions" className={cn("flex shrink-0 items-center gap-2", className)} {...props} />;
}

function ItemHeader({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			data-slot="item-header"
			className={cn("flex basis-full items-center justify-between gap-2", className)}
			{...props}
		/>
	);
}

export { Item, ItemActions, ItemContent, ItemHeader, ItemTitle };
