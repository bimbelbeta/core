import { Input as InputPrimitive, InputClear, InputGroup as InputGroupPrimitive } from "@ui-sdk/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputGroupSizes = {
	default: "border-input h-9",
	lg: "border-primary-100 h-auto [&>input]:h-auto [&>input]:py-2.5 [&>input]:placeholder:text-neutral-500",
} as const;

function InputGroup({
	className,
	size = "default",
	...props
}: Omit<ComponentProps<typeof InputGroupPrimitive>, "className"> & {
	className?: string;
	size?: keyof typeof inputGroupSizes;
}) {
	return (
		<InputGroupPrimitive
			data-size={size}
			className={cn(
				"group/input-group dark:bg-input/30 relative flex w-full items-center rounded-md border transition-[color,box-shadow] duration-150 ease-(--ease-out) outline-none",
				"min-w-0 has-[>textarea]:h-auto",
				inputGroupSizes[size],

				"has-[>[data-align=inline-start]]:[&>input]:pl-2",
				"has-[>[data-align=inline-end]]:[&>input]:pr-2",
				"has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:[&>input]:pb-3",
				"has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3",

				size === "lg"
					? "has-[input:focus-visible]:border-primary-600 has-[input:focus-visible]:ring-primary-600/20 has-[input:focus-visible]:ring-[3px]"
					: "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-ring/50 has-[input:focus-visible]:ring-[3px]",

				"has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",

				className,
			)}
			{...props}
		/>
	);
}

const inputGroupAddonVariants = cva(
	"text-muted-foreground flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium select-none group-data-disabled/input-group:opacity-50 [&>kbd]:rounded-sm [&>svg:not([class*='size-'])]:size-4",
	{
		variants: {
			align: {
				"inline-start": "order-first pl-3 has-[>button]:ml-[-0.45rem] has-[>kbd]:ml-[-0.35rem]",
				"inline-end": "order-last pr-3 has-[>button]:mr-[-0.45rem] has-[>kbd]:mr-[-0.35rem]",
				"block-start":
					"order-first w-full justify-start px-3 pt-3 group-has-[>input]/input-group:pt-2.5 [.border-b]:pb-3",
				"block-end": "order-last w-full justify-start px-3 pb-3 group-has-[>input]/input-group:pb-2.5 [.border-t]:pt-3",
			},
		},
		defaultVariants: {
			align: "inline-start",
		},
	},
);

function InputGroupAddon({
	className,
	align = "inline-start",
	...props
}: ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
	return (
		<div
			data-slot="input-group-addon"
			data-align={align}
			className={cn(inputGroupAddonVariants({ align }), className)}
			{...props}
		/>
	);
}

const inputGroupButtonVariants = cva("flex items-center gap-2 text-sm shadow-none", {
	variants: {
		size: {
			xs: "h-6 gap-1 rounded-sm px-2 has-[>svg]:px-2 [&>svg:not([class*='size-'])]:size-3.5",
			sm: "h-8 gap-1.5 rounded-md px-2.5 has-[>svg]:px-2.5",
			"icon-xs": "size-6 rounded-sm p-0 has-[>svg]:p-0",
			"icon-sm": "size-8 p-0 has-[>svg]:p-0",
		},
	},
	defaultVariants: {
		size: "xs",
	},
});

function InputGroupButton({
	className,
	type = "button",
	variant = "ghost",
	size = "xs",
	...props
}: Omit<ComponentProps<typeof Button>, "size"> & VariantProps<typeof inputGroupButtonVariants>) {
	return (
		<Button
			type={type}
			data-size={size}
			variant={variant}
			className={cn(inputGroupButtonVariants({ size }), className)}
			{...props}
		/>
	);
}

function InputGroupInput({
	className,
	...props
}: Omit<ComponentProps<typeof InputPrimitive>, "className"> & { className?: string }) {
	return (
		<InputPrimitive
			data-slot="input-group-control"
			className={cn(
				"placeholder:text-muted-foreground flex h-9 w-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-1 text-base outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
				className,
			)}
			{...props}
		/>
	);
}

function InputGroupClear({
	className,
	...props
}: Omit<ComponentProps<typeof InputClear>, "className"> & { className?: string }) {
	return (
		<InputClear
			className={cn(
				"text-muted-foreground hover:bg-muted hover:text-foreground relative mr-1.5 flex size-6 shrink-0 items-center justify-center rounded-sm transition-[color,background-color,transform] duration-150 ease-(--ease-out) active:scale-95 pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-[''] [&>svg:not([class*='size-'])]:size-3.5",
				className,
			)}
			{...props}
		/>
	);
}

export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupClear, InputGroupInput };
