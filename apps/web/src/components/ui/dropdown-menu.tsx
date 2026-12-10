import { MenuContent, MenuItem, MenuSeparator } from "@ui-sdk/react/menu";
import type * as React from "react";

import { cn } from "@/lib/utils";
import { popupSurface, type WithClassName } from "./surfaces";

function DropdownMenuContent({
	className,
	sideOffset = 4,
	...props
}: WithClassName<React.ComponentProps<typeof MenuContent>>) {
	return (
		<MenuContent
			sideOffset={sideOffset}
			className={cn(
				popupSurface,
				"max-h-(--available-height) min-w-32 overflow-x-hidden overflow-y-auto overscroll-contain p-1",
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

export { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator };
export { Menu as DropdownMenu, MenuTrigger as DropdownMenuTrigger } from "@ui-sdk/react/menu";
