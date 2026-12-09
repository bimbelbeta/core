import { XIcon } from "@phosphor-icons/react";
import {
	Dialog as DialogPrimitive,
	DialogBackdrop,
	DialogClose as DialogClosePrimitive,
	DialogContent as DialogContentPrimitive,
	DialogDescription as DialogDescriptionPrimitive,
	DialogTitle as DialogTitlePrimitive,
	DialogTrigger as DialogTriggerPrimitive,
} from "@ui-sdk/react/dialog";
import type * as React from "react";

import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

const backdropClassName =
	"fixed inset-0 bg-black/50 transition-opacity duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none";
const popupClassName =
	"bg-background fixed inset-0 m-auto grid h-fit max-h-[85dvh] w-full max-w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-lg border shadow-lg outline-none transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";

function Dialog(props: React.ComponentProps<typeof DialogPrimitive>) {
	return <DialogPrimitive {...props} />;
}

function DialogTrigger(props: React.ComponentProps<typeof DialogTriggerPrimitive>) {
	return <DialogTriggerPrimitive {...props} />;
}

function DialogClose(props: React.ComponentProps<typeof DialogClosePrimitive>) {
	return <DialogClosePrimitive {...props} />;
}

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
			<DialogBackdrop className={backdropClassName} />
			<DialogContentPrimitive className={cn(popupClassName, dialogSizes[size], className)} {...props}>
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

export {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
};
