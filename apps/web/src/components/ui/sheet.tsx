import { XIcon } from "@phosphor-icons/react";
import {
	Drawer as DrawerPrimitive,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerTitle,
} from "@ui-sdk/react/drawer";
import type * as React from "react";

import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function Sheet(props: React.ComponentProps<typeof DrawerPrimitive>) {
	return <DrawerPrimitive {...props} />;
}

const sheetVariants = {
	panel: "bg-background h-full w-3/4 p-6 shadow-lg data-[side=left]:border-r data-[side=right]:border-l sm:max-w-sm",
	screen: "pt-safe-6 pb-safe-6 flex h-dvh w-full flex-col bg-white px-6",
} as const;

function SheetContent({
	className,
	children,
	variant = "panel",
	showCloseButton = true,
	...props
}: WithClassName<React.ComponentProps<typeof DrawerContent>> & {
	children?: React.ReactNode;
	variant?: keyof typeof sheetVariants;
	showCloseButton?: boolean;
}) {
	return (
		<>
			<DrawerBackdrop className="bg-black/80" />
			<DrawerContent
				className={cn("gap-4 overflow-y-auto overscroll-contain", sheetVariants[variant], className)}
				{...props}
			>
				{children}
				{showCloseButton && (
					<DrawerClose className="ring-offset-background focus:ring-ring absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:pointer-events-none">
						<XIcon className="size-4" />
						<span className="sr-only">Tutup</span>
					</DrawerClose>
				)}
			</DrawerContent>
		</>
	);
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("flex flex-col space-y-2 text-center sm:text-left", className)} {...props} />;
}

function SheetTitle({ className, ...props }: WithClassName<React.ComponentProps<typeof DrawerTitle>>) {
	return <DrawerTitle className={cn("text-foreground text-lg font-semibold", className)} {...props} />;
}

function SheetDescription({ className, ...props }: WithClassName<React.ComponentProps<typeof DrawerDescription>>) {
	return <DrawerDescription className={cn("text-muted-foreground text-sm", className)} {...props} />;
}

export { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle };
