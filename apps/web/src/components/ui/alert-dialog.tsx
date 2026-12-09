import {
	AlertDialog as AlertDialogPrimitive,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent as AlertDialogContentPrimitive,
	AlertDialogDescription as AlertDialogDescriptionPrimitive,
	AlertDialogTitle as AlertDialogTitlePrimitive,
	AlertDialogTrigger as AlertDialogTriggerPrimitive,
} from "@ui-sdk/react/alert-dialog";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function AlertDialog(props: React.ComponentProps<typeof AlertDialogPrimitive>) {
	return <AlertDialogPrimitive {...props} />;
}

function AlertDialogTrigger(props: React.ComponentProps<typeof AlertDialogTriggerPrimitive>) {
	return <AlertDialogTriggerPrimitive {...props} />;
}

const alertDialogSizes = {
	default: "gap-3 p-4 sm:p-5",
	sm: "gap-2.5 p-3 sm:p-4",
} as const;

function AlertDialogContent({
	size = "default",
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogContentPrimitive>> & {
	size?: keyof typeof alertDialogSizes;
}) {
	return (
		<>
			<AlertDialogBackdrop className="fixed inset-0 bg-black/50 transition-opacity duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
			<AlertDialogContentPrimitive
				className={cn(
					"bg-background fixed inset-0 m-auto grid h-fit max-h-[85dvh] w-full max-w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-lg border shadow-lg transition-[opacity,scale] duration-200 ease-(--ease-out) outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none sm:max-w-lg",
					alertDialogSizes[size],
					className,
				)}
				{...props}
			/>
		</>
	);
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-dialog-header"
			className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
			{...props}
		/>
	);
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-dialog-footer"
			className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
			{...props}
		/>
	);
}

function AlertDialogTitle({
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogTitlePrimitive>>) {
	return <AlertDialogTitlePrimitive className={cn("text-base font-semibold", className)} {...props} />;
}

function AlertDialogDescription({
	className,
	...props
}: WithClassName<React.ComponentProps<typeof AlertDialogDescriptionPrimitive>>) {
	return <AlertDialogDescriptionPrimitive className={cn("text-muted-foreground text-sm", className)} {...props} />;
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
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
};
