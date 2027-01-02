import {
	AlertDialog as AlertDialogPrimitive,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent as AlertDialogContentPrimitive,
	AlertDialogDescription as AlertDialogDescriptionPrimitive,
	AlertDialogTitle as AlertDialogTitlePrimitive,
} from "@ui-sdk/react/alert-dialog";
import { useEffect } from "react";
import type { ComponentProps } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ConfirmDialogOptions } from "./confirm";
import { confirmController } from "./confirm-controller";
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
}: WithClassName<ComponentProps<typeof AlertDialogContentPrimitive>> & {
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

function AlertDialogHeader({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="alert-dialog-header" className={cn(modalHeaderSurface, className)} {...props} />;
}

function AlertDialogBody({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="alert-dialog-body" className={cn(modalBodySurface, className)} {...props} />;
}

function AlertDialogFooter({ className, ...props }: ComponentProps<"div">) {
	return <div data-slot="alert-dialog-footer" className={cn(modalFooterSurface, className)} {...props} />;
}

function AlertDialogTitle({ className, ...props }: WithClassName<ComponentProps<typeof AlertDialogTitlePrimitive>>) {
	return (
		<AlertDialogTitlePrimitive
			data-slot="alert-dialog-title"
			className={cn(
				"text-foreground min-w-0 text-[15px] leading-snug font-semibold tracking-[-0.015em] wrap-break-word",
				className,
			)}
			{...props}
		/>
	);
}

function AlertDialogDescription({
	className,
	...props
}: WithClassName<ComponentProps<typeof AlertDialogDescriptionPrimitive>>) {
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
	isPending,
	onClick,
	...props
}: Omit<ComponentProps<typeof Button>, "onClick"> &
	Pick<ComponentProps<typeof AlertDialogClose>, "action" | "onClick">) {
	return (
		<AlertDialogClose
			value="confirm"
			action={action}
			onClick={onClick}
			render={(closeProps, state) => (
				<>
					<ActionError error={state.error} />
					<Button {...props} {...closeProps} isPending={isPending || state.pending} />
				</>
			)}
		/>
	);
}

function AlertDialogCancel({ size = "default", ...props }: ComponentProps<typeof Button>) {
	return <AlertDialogClose render={<Button variant="outline" size={size} {...props} />} />;
}

function ConfirmHost({ onReady }: { onReady?: () => void | (() => void) }) {
	useEffect(() => onReady?.(), [onReady]);

	return (
		<AlertDialogPrimitive controller={confirmController.controller} pendingAnnouncement="Memproses...">
			<AlertDialogBackdrop className={modalBackdrop} />
			<AlertDialogContentPrimitive<ConfirmDialogOptions>
				data-slot="alert-dialog-content"
				className={cn(modalSurface, alertDialogSizes.sm)}
			>
				{({ payload }) =>
					payload ? (
						<>
							<AlertDialogHeader>
								<AlertDialogTitle>{payload.title}</AlertDialogTitle>
							</AlertDialogHeader>
							{payload.description && (
								<AlertDialogBody>
									<AlertDialogDescription>{payload.description}</AlertDialogDescription>
								</AlertDialogBody>
							)}
							<AlertDialogFooter>
								<AlertDialogCancel size={payload.size}>{payload.cancelLabel ?? "Batal"}</AlertDialogCancel>
								<AlertDialogAction
									variant={payload.variant}
									size={payload.size}
									icon={payload.icon}
									action={payload.action}
								>
									{payload.confirmLabel ?? "Lanjutkan"}
								</AlertDialogAction>
							</AlertDialogFooter>
						</>
					) : null
				}
			</AlertDialogContentPrimitive>
		</AlertDialogPrimitive>
	);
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
	ConfirmHost,
};
export { AlertDialog, AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
