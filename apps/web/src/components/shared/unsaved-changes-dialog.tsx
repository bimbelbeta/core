import { useBlocker } from "@tanstack/react-router";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function UnsavedChangesDialog({
	open,
	onKeepEditing,
	onDiscard,
}: {
	open: boolean;
	onKeepEditing: () => void;
	onDiscard: () => void;
}) {
	return (
		<AlertDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) onKeepEditing();
			}}
		>
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle>Buang perubahan?</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>Perubahan di halaman ini belum disimpan.</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Lanjut mengedit</AlertDialogCancel>
					<Button size="xs" variant="destructive" onClick={onDiscard}>
						Buang perubahan
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

/** Asks before any navigation, including a tab change or closing the page, while `hasChanges` returns true. */
export function UnsavedChangesGuard({ hasChanges }: { hasChanges: () => boolean }) {
	const blocker = useBlocker({
		shouldBlockFn: hasChanges,
		enableBeforeUnload: hasChanges,
		withResolver: true,
	});

	return (
		<UnsavedChangesDialog
			open={blocker.status === "blocked"}
			onKeepEditing={() => blocker.reset?.()}
			onDiscard={() => blocker.proceed?.()}
		/>
	);
}
