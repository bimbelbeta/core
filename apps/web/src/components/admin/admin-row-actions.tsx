import { DotsThreeIcon, TrashIcon } from "@phosphor-icons/react";
import type * as React from "react";
import {
	AlertDialog,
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
			<DropdownMenuTrigger asChild>
				<Button variant="ghost" size="icon-xs" aria-label={label}>
					<DotsThreeIcon className="size-4" weight="bold" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">{children}</DropdownMenuContent>
		</DropdownMenu>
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
	isPending = false,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: React.ReactNode;
	isPending?: boolean;
	onConfirm: () => void;
}) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent onClick={(event) => event.stopPropagation()}>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs" disabled={isPending}>
						Batal
					</AlertDialogCancel>
					<Button size="xs" variant="destructive" isPending={isPending} disabled={isPending} onClick={onConfirm}>
						Hapus
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
