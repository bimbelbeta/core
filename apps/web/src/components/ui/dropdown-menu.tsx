import { Menu as MenuPrimitive, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@ui-sdk/react/menu";
import type * as React from "react";

import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function DropdownMenu(props: React.ComponentProps<typeof MenuPrimitive>) {
	return <MenuPrimitive {...props} />;
}

function DropdownMenuTrigger(props: React.ComponentProps<typeof MenuTrigger>) {
	return <MenuTrigger {...props} />;
}

function DropdownMenuContent({
	className,
	sideOffset = 4,
	...props
}: WithClassName<React.ComponentProps<typeof MenuContent>>) {
	return (
		<MenuContent
			sideOffset={sideOffset}
			className={cn(
				"bg-popover text-popover-foreground max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain rounded-md border p-1 shadow-md outline-hidden transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuItem({
	className,
	inset,
	variant = "default",
	...props
}: WithClassName<React.ComponentProps<typeof MenuItem>> & {
	inset?: boolean;
	variant?: "default" | "destructive";
}) {
	return (
		<MenuItem
			destructive={variant === "destructive"}
			data-inset={inset}
			className={cn(
				"data-highlighted:bg-accent data-highlighted:text-accent-foreground data-destructive:text-destructive data-destructive:data-highlighted:bg-destructive/10 data-destructive:data-highlighted:text-destructive [&_svg:not([class*='text-'])]:text-muted-foreground data-destructive:*:[svg]:text-destructive! relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuLabel({ className, inset, ...props }: React.ComponentProps<"div"> & { inset?: boolean }) {
	return (
		<div
			data-slot="dropdown-menu-label"
			data-inset={inset}
			className={cn("px-2 py-1.5 text-sm font-medium data-inset:pl-8", className)}
			{...props}
		/>
	);
}

function DropdownMenuSeparator({ className, ...props }: WithClassName<React.ComponentProps<typeof MenuSeparator>>) {
	return <MenuSeparator className={cn("bg-border -mx-1 my-1 h-px", className)} {...props} />;
}

export {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
};
