import { ArrowSquareOutIcon, DotsThreeIcon, TrashIcon } from "@phosphor-icons/react";
import type * as React from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AdminRowActions({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={label} />}>
				<DotsThreeIcon className="size-4" weight="bold" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">{children}</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function AdminRowLinkItem({ children, render }: { children: React.ReactNode; render: React.ReactElement }) {
	return (
		<DropdownMenuItem render={render}>
			<ArrowSquareOutIcon className="size-4" /> {children}
		</DropdownMenuItem>
	);
}

export function AdminRowDeleteItem({ children, onSelect }: { children: React.ReactNode; onSelect: () => void }) {
	return (
		<DropdownMenuItem variant="destructive" onSelect={onSelect}>
			<TrashIcon className="size-4" /> {children}
		</DropdownMenuItem>
	);
}

export function AdminDeleteConfirm({
	open,
	onOpenChange,
	trigger,
	title,
	description,
	confirmLabel = "Hapus",
	onConfirm,
}: {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	trigger?: React.ReactElement;
	title: string;
	description: React.ReactNode;
	confirmLabel?: string;
	onConfirm: () => Promise<unknown>;
}) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			{trigger && <AlertDialogTrigger render={trigger} />}
			<AlertDialogContent onClick={(event) => event.stopPropagation()}>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					<AlertDialogAction size="xs" variant="destructive" action={onConfirm}>
						{confirmLabel}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
