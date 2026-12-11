import { ArrowSquareOutIcon, DotsThreeIcon, TrashIcon } from "@phosphor-icons/react";
import type * as React from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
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
	title,
	description,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: React.ReactNode;
	onConfirm: () => Promise<unknown>;
}) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent onClick={(event) => event.stopPropagation()}>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					<AlertDialogAction size="xs" variant="destructive" action={onConfirm}>
						Hapus
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
