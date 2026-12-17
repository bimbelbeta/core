import {
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent as AlertDialogContentPrimitive,
	AlertDialogDescription as AlertDialogDescriptionPrimitive,
	AlertDialogTitle as AlertDialogTitlePrimitive,
} from "@ui-sdk/react/alert-dialog";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { modalBackdrop, modalBodySurface, modalFooterSurface, modalHeaderSurface, modalSurface } from "./surfaces";
import type { WithClassName } from "./surfaces";

const alertDialogSizes = {
	xs: "sm:max-w-sm",
	sm: "sm:max-w-md",
	default: "sm:max-w-lg",
} as const;

function AlertDialogContent({
	size = "sm",
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogContentPrimitive>> & {
	size?: keyof typeof alertDialogSizes;
}) {
	return (
		<>
			<AlertDialogBackdrop className={modalBackdrop} />
			<AlertDialogContentPrimitive
				data-slot="alert-dialog-content"
				className={cn(modalSurface, alertDialogSizes[size], className)}
				{...props}
			/>
		</>
	);
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="alert-dialog-header" className={cn(modalHeaderSurface, className)} {...props} />;
}

function AlertDialogBody({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="alert-dialog-body" className={cn(modalBodySurface, className)} {...props} />;
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="alert-dialog-footer" className={cn(modalFooterSurface, className)} {...props} />;
}

function AlertDialogTitle({
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogTitlePrimitive>>) {
	return (
		<AlertDialogTitlePrimitive
			data-slot="alert-dialog-title"
			className={cn("text-foreground text-[15px] leading-snug font-semibold tracking-[-0.015em]", className)}
			{...props}
		/>
	);
}

function AlertDialogDescription({
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogDescriptionPrimitive>>) {
	return (
		<AlertDialogDescriptionPrimitive
			data-slot="alert-dialog-description"
			className={cn("text-muted-foreground text-sm leading-relaxed", className)}
			{...props}
		/>
	);
}

function AlertDialogAction({
	action,
	...props
}: React.ComponentProps<typeof Button> & Pick<React.ComponentProps<typeof AlertDialogClose>, "action">) {
	return <AlertDialogClose value="confirm" action={action} render={<Button {...props} />} />;
}

function AlertDialogCancel({ size = "default", ...props }: React.ComponentProps<typeof Button>) {
	return <AlertDialogClose render={<Button variant="outline" size={size} {...props} />} />;
}

export {
	AlertDialogAction,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
};
export { AlertDialog, AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
