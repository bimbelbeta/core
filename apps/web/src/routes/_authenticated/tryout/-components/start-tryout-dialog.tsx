import type { ReactElement } from "react";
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
import { getErrorMessage } from "@/lib/error-message";

export function StartTryoutDialog({
	trigger,
	title,
	confirmLabel,
	error,
	onConfirm,
}: {
	trigger: ReactElement;
	title: string;
	confirmLabel: string;
	error: Error | null;
	onConfirm: () => Promise<void>;
}) {
	return (
		<AlertDialog>
			<AlertDialogTrigger render={trigger} />
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>
						Waktu langsung berjalan dan tidak bisa dijeda. Pastikan koneksi internetmu stabil.
					</AlertDialogDescription>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{getErrorMessage(error)}
						</p>
					)}
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel>Batal</AlertDialogCancel>
					<AlertDialogAction action={onConfirm}>{confirmLabel}</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
