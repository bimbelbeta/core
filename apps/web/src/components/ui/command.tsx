import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import {
	Command as CommandPrimitive,
	CommandEmpty as CommandEmptyPrimitive,
	CommandGroup as CommandGroupPrimitive,
	CommandGroupLabel,
	CommandInput as CommandInputPrimitive,
	CommandItem as CommandItemPrimitive,
	CommandList as CommandListPrimitive,
} from "@ui-sdk/react/command";
import {
	Dialog,
	DialogBackdrop,
	DialogClose as DialogClosePrimitive,
	DialogContent as DialogContentPrimitive,
	DialogDescription,
	DialogTitle,
} from "@ui-sdk/react/dialog";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { useRef } from "react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { modalBackdropBase, modalSurfaceBase } from "./surfaces";
import type { WithClassName } from "./surfaces";

function Command({ className, ...props }: WithClassName<ComponentProps<typeof CommandPrimitive>>) {
	return (
		<CommandPrimitive
			data-slot="command"
			className={cn("text-foreground flex h-full min-h-0 w-full flex-col overflow-hidden", className)}
			{...props}
		/>
	);
}

function CommandDialog({
	title = "Cari di Bimbel Beta",
	description = "Cari halaman, tryout, kelas, riwayat, atau program studi.",
	open,
	onOpenChange,
	trigger,
	className,
	children,
	...props
}: WithClassName<ComponentProps<typeof DialogContentPrimitive>> & {
	title?: string;
	description?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	trigger?: ReactNode;
	children?: ReactNode;
}) {
	const contentRef = useRef<HTMLDivElement>(null);

	useShortcut(open ? "mod+k" : null, () => onOpenChange(false), { layer: contentRef });

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			{trigger}
			<DialogBackdrop className={modalBackdropBase} />
			<DialogContentPrimitive
				ref={contentRef}
				data-slot="command-dialog"
				className={cn(
					modalSurfaceBase,
					"bg-popover top-[12dvh] bottom-auto my-0 max-h-[min(34rem,76dvh)] p-0 sm:max-w-xl",
					className,
				)}
				{...props}
			>
				<DialogTitle className="sr-only">{title}</DialogTitle>
				<DialogDescription className="sr-only">{description}</DialogDescription>
				{children}
			</DialogContentPrimitive>
		</Dialog>
	);
}

function CommandInput({
	className,
	trailing,
	...props
}: WithClassName<ComponentProps<typeof CommandInputPrimitive>> & {
	trailing?: ReactNode;
}) {
	return (
		<div data-slot="command-input-wrapper" className="flex h-12 shrink-0 items-center gap-2.5 border-b px-4">
			<MagnifyingGlassIcon aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
			<CommandInputPrimitive
				data-slot="command-input"
				className={cn(
					"text-foreground placeholder:text-muted-foreground flex h-full w-full min-w-0 bg-transparent text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
					className,
				)}
				{...props}
			/>
			{trailing}
			<DialogClosePrimitive
				aria-label="Tutup"
				className="text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring relative inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-[color,background-color,transform] duration-150 ease-(--ease-out) focus-visible:ring-2 focus-visible:outline-hidden active:scale-95 sm:hidden pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']"
			>
				<XIcon weight="bold" className="size-4" />
			</DialogClosePrimitive>
		</div>
	);
}

function CommandList({ className, ...props }: WithClassName<ComponentProps<typeof CommandListPrimitive>>) {
	return (
		<CommandListPrimitive
			data-slot="command-list"
			className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 outline-hidden", className)}
			{...props}
		/>
	);
}

function CommandEmpty({ className, ...props }: WithClassName<ComponentProps<typeof CommandEmptyPrimitive>>) {
	return (
		<CommandEmptyPrimitive
			data-slot="command-empty"
			className={cn("text-muted-foreground px-4 py-8 text-center text-sm empty:hidden", className)}
			{...props}
		/>
	);
}

function CommandGroup({
	className,
	heading,
	children,
	...props
}: Omit<WithClassName<ComponentProps<typeof CommandGroupPrimitive>>, "children"> & {
	heading?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<CommandGroupPrimitive data-slot="command-group" className={cn("flex flex-col gap-0.5 py-1", className)} {...props}>
			{heading && (
				<CommandGroupLabel
					data-slot="command-group-heading"
					className="text-muted-foreground px-2.5 py-1 text-xs font-medium"
				>
					{heading}
				</CommandGroupLabel>
			)}
			{children}
		</CommandGroupPrimitive>
	);
}

function CommandItem({ className, ...props }: WithClassName<ComponentProps<typeof CommandItemPrimitive>>) {
	return (
		<CommandItemPrimitive
			data-slot="command-item"
			className={cn(
				"data-highlighted:bg-accent data-highlighted:text-accent-foreground text-foreground flex cursor-(--cursor-interactive) items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
				className,
			)}
			{...props}
		/>
	);
}

export { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList };
