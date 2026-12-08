import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

interface AdminContentDeleteDialogProps {
	triggerLabel: string;
	title: string;
	description: string;
	confirmLabel: string;
	isPending: boolean;
	onConfirm: () => void;
}

export function AdminContentDeleteDialog({
	triggerLabel,
	title,
	description,
	confirmLabel,
	isPending,
	onConfirm,
}: AdminContentDeleteDialogProps) {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild>
				<Button isPending={isPending} type="button" variant="destructive" disabled={isPending} size="xs">
					{triggerLabel}
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					<AlertDialogAction size="xs" onClick={onConfirm}>
						{confirmLabel}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

interface AdminContentEditorHeaderProps {
	title: string;
	children: React.ReactNode;
}

export function AdminContentEditorHeader({ title, children }: AdminContentEditorHeaderProps) {
	return (
		<div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
			<Typography variant="subtitle4">{title}</Typography>
			<div className="flex items-center gap-2">{children}</div>
		</div>
	);
}
