import {
	AlertDialog as AlertDialogPrimitive,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent as AlertDialogContentPrimitive,
	AlertDialogDescription as AlertDialogDescriptionPrimitive,
	AlertDialogTitle as AlertDialogTitlePrimitive,
	createConfirm,
} from "@ui-sdk/react/alert-dialog";
import type { ComponentProps, ReactNode } from "react";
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
			className={cn("text-foreground text-[15px] leading-snug font-semibold tracking-[-0.015em]", className)}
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
	...props
}: ComponentProps<typeof Button> & Pick<ComponentProps<typeof AlertDialogClose>, "action">) {
	return (
		<AlertDialogClose
			value="confirm"
			action={action}
			render={(closeProps, state) => <Button {...props} {...closeProps} isPending={isPending || state.pending} />}
		/>
	);
}

function AlertDialogCancel({ size = "default", ...props }: ComponentProps<typeof Button>) {
	return <AlertDialogClose render={<Button variant="outline" size={size} {...props} />} />;
}

interface ConfirmDialogOptions {
	title: string;
	description?: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	variant?: ComponentProps<typeof Button>["variant"];
	size?: ComponentProps<typeof Button>["size"];
	icon?: ReactNode;
	action?: () => Promise<void> | void;
}

const confirm = createConfirm<ConfirmDialogOptions>();

function ConfirmHost() {
	return (
		<AlertDialogPrimitive controller={confirm.controller} pendingAnnouncement="Memproses...">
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
	confirm,
	ConfirmHost,
};
export { AlertDialog, AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
