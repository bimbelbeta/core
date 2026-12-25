import { Menu, MenuContent, MenuItem } from "@ui-sdk/react/menu";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";
import type { WithClassName } from "./surfaces";

function DropdownMenu(props: ComponentProps<typeof Menu>) {
	return <Menu presentation="auto" {...props} />;
}

function DropdownMenuContent({
	className,
	sideOffset = 4,
	...props
}: WithClassName<ComponentProps<typeof MenuContent>>) {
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
}: WithClassName<ComponentProps<typeof MenuItem>> & {
	inset?: boolean;
	variant?: "default" | "destructive";
}) {
	return (
		<MenuItem
			destructive={variant === "destructive"}
			data-inset={inset}
			className={cn(
				"data-highlighted:bg-accent data-highlighted:text-accent-foreground data-destructive:text-destructive data-destructive:data-highlighted:bg-destructive/10 data-destructive:data-highlighted:text-destructive [&_svg:not([class*='text-'])]:text-muted-foreground data-destructive:*:[svg]:text-destructive! in-sheet:py-3 relative flex cursor-(--cursor-interactive) items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuLabel({ className, inset, ...props }: ComponentProps<"div"> & { inset?: boolean }) {
	return (
		<div
			data-slot="dropdown-menu-label"
			data-inset={inset}
			className={cn("px-2 py-1.5 text-sm font-medium data-inset:pl-8", className)}
			{...props}
		/>
	);
}

export { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel };
export { MenuTrigger as DropdownMenuTrigger } from "@ui-sdk/react/menu";
