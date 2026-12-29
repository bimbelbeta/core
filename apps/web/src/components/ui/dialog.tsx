import { XIcon } from "@phosphor-icons/react";
import {
	DialogBackdrop,
	DialogClose as DialogClosePrimitive,
	DialogContent as DialogContentPrimitive,
	DialogDescription as DialogDescriptionPrimitive,
	DialogTitle as DialogTitlePrimitive,
} from "@ui-sdk/react/dialog";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";
import {
	modalBackdrop,
	modalBodyPlainSurface,
	modalBodySurface,
	modalFooterSurface,
	modalHeaderSurface,
	modalSurface,
} from "./surfaces";
import type { WithClassName } from "./surfaces";

const dialogSizes = {
	xs: "sm:max-w-sm",
	sm: "sm:max-w-md",
	default: "sm:max-w-lg",
	lg: "sm:max-w-2xl",
	xl: "h-[min(85dvh,46rem)] sm:max-w-4xl",
	full: "h-[90dvh] max-h-[90dvh] sm:max-w-[calc(100%-3rem)]",
} as const;

function DialogContent({
	size = "default",
	className,
	children,
	showCloseButton = true,
	...props
}: WithClassName<ComponentProps<typeof DialogContentPrimitive>> & {
	size?: keyof typeof dialogSizes;
	showCloseButton?: boolean;
	children?: ReactNode;
}) {
	return (
		<>
			<DialogBackdrop className={modalBackdrop} />
			<DialogContentPrimitive
				data-slot="dialog-content"
				data-has-close={showCloseButton || undefined}
				className={cn(modalSurface, dialogSizes[size], className)}
				{...props}
			>
				{children}
				{showCloseButton && (
					<DialogClosePrimitive className="text-muted-foreground hover:bg-primary-1000/7 hover:text-foreground focus-visible:ring-ring/50 absolute top-2.5 right-2.5 inline-flex size-7 items-center justify-center rounded-lg transition-[color,background-color,transform] duration-150 ease-(--ease-out) focus-visible:ring-[3px] focus-visible:outline-hidden active:scale-95 disabled:pointer-events-none pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-[''] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4">
						<XIcon weight="bold" />
						<span className="sr-only">Tutup</span>
					</DialogClosePrimitive>
				)}
			</DialogContentPrimitive>
		</>
	);
}

function DialogHeader({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="dialog-header" className={cn(modalHeaderSurface, className)} {...props} />;
}

function DialogBody({ variant = "card", className, ...props }: ComponentProps<"div"> & { variant?: "card" | "plain" }) {
	return (
		<div
			data-slot="dialog-body"
			className={cn(variant === "plain" ? modalBodyPlainSurface : modalBodySurface, className)}
			{...props}
		/>
	);
}

function DialogFooter({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="dialog-footer" className={cn(modalFooterSurface, className)} {...props} />;
}

function DialogTitle({ className, ...props }: WithClassName<ComponentProps<typeof DialogTitlePrimitive>>) {
	return (
		<DialogTitlePrimitive
			data-slot="dialog-title"
			className={cn(
				"text-foreground min-w-0 text-[15px] leading-snug font-semibold tracking-[-0.015em] wrap-break-word",
				className,
			)}
			{...props}
		/>
	);
}

function DialogDescription({ className, ...props }: WithClassName<ComponentProps<typeof DialogDescriptionPrimitive>>) {
	return (
		<DialogDescriptionPrimitive
			data-slot="dialog-description"
			className={cn("text-muted-foreground text-sm leading-relaxed", className)}
			{...props}
		/>
	);
}

export { DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle };
export { Dialog, DialogTrigger, DialogClose, DialogShortcut } from "@ui-sdk/react/dialog";
