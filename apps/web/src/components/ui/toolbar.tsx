import {
	Toolbar as ToolbarPrimitive,
	ToolbarButton as ToolbarButtonPrimitive,
	ToolbarSeparator as ToolbarSeparatorPrimitive,
} from "@ui-sdk/react/toolbar";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Toolbar({ className, ...props }: WithClassName<ComponentProps<typeof ToolbarPrimitive>>) {
	return (
		<ToolbarPrimitive data-slot="toolbar" className={cn("flex flex-wrap items-center gap-0.5", className)} {...props} />
	);
}

function ToolbarButton({
	className,
	variant = "ghost",
	size = "icon-xs",
	...props
}: WithClassName<ComponentProps<typeof ToolbarButtonPrimitive>> & VariantProps<typeof buttonVariants>) {
	return (
		<ToolbarButtonPrimitive
			data-slot="toolbar-button"
			className={cn(
				buttonVariants({ variant, size }),
				"data-disabled:pointer-events-none data-disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}

function ToolbarSeparator({ className, ...props }: WithClassName<ComponentProps<typeof ToolbarSeparatorPrimitive>>) {
	return (
		<ToolbarSeparatorPrimitive
			data-slot="toolbar-separator"
			className={cn(
				"bg-border shrink-0 data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:mx-1 data-[orientation=vertical]:h-5 data-[orientation=vertical]:w-px",
				className,
			)}
			{...props}
		/>
	);
}

export { Toolbar, ToolbarButton, ToolbarSeparator };
