import { XIcon } from "@phosphor-icons/react";
import {
	DialogBackdrop,
	DialogClose as DialogClosePrimitive,
	DialogContent as DialogContentPrimitive,
	DialogDescription as DialogDescriptionPrimitive,
	DialogTitle as DialogTitlePrimitive,
} from "@ui-sdk/react/dialog";
import type * as React from "react";

import { cn } from "@/lib/utils";
import { modalBackdrop, modalSurface, type WithClassName } from "./surfaces";

const dialogSizes = {
	default: "gap-3 p-4 sm:max-w-lg sm:p-5",
	sm: "gap-2.5 p-3 sm:max-w-md sm:p-4",
	lg: "gap-3 p-4 sm:max-w-2xl sm:p-5",
} as const;

function DialogContent({
	size = "default",
	className,
	children,
	showCloseButton = true,
	...props
}: WithClassName<React.ComponentProps<typeof DialogContentPrimitive>> & {
	size?: keyof typeof dialogSizes;
	showCloseButton?: boolean;
	children?: React.ReactNode;
}) {
	const closeButtonClass = size === "sm" ? "absolute top-3 right-3 sm:top-4 sm:right-4" : "absolute top-4 right-4";
	return (
		<>
			<DialogBackdrop className={modalBackdrop} />
			<DialogContentPrimitive className={cn(modalSurface, dialogSizes[size], className)} {...props}>
				{children}
				{showCloseButton && (
					<DialogClosePrimitive
						className={cn(
							"ring-offset-background focus:ring-ring rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
							closeButtonClass,
						)}
					>
						<XIcon />
						<span className="sr-only">Tutup</span>
					</DialogClosePrimitive>
				)}
			</DialogContentPrimitive>
		</>
	);
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-header"
			className={cn("flex flex-col gap-1.5 text-center sm:text-left", className)}
			{...props}
		/>
	);
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dialog-footer"
			className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
			{...props}
		/>
	);
}

function DialogTitle({ className, ...props }: WithClassName<React.ComponentProps<typeof DialogTitlePrimitive>>) {
	return <DialogTitlePrimitive className={cn("text-base leading-none font-semibold", className)} {...props} />;
}

function DialogDescription({
	className,
	...props
}: WithClassName<React.ComponentProps<typeof DialogDescriptionPrimitive>>) {
	return <DialogDescriptionPrimitive className={cn("text-muted-foreground text-sm", className)} {...props} />;
}

export { DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle };
export { Dialog, DialogTrigger, DialogClose } from "@ui-sdk/react/dialog";
