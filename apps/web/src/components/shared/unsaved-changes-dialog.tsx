import { useBlocker } from "@tanstack/react-router";
import type { ShouldBlockFn } from "@tanstack/react-router";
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
					<AlertDialogDescription>Perubahan yang belum disimpan akan hilang.</AlertDialogDescription>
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

/**
 * Asks before any navigation, including a tab change or closing the page, while `hasChanges` returns true.
 * `isLeaving` lets a navigation that keeps the form on the page through.
 */
export function UnsavedChangesGuard({
	hasChanges,
	isLeaving = () => true,
}: {
	hasChanges: () => boolean;
	isLeaving?: (next: Parameters<ShouldBlockFn>[0]["next"]) => boolean;
}) {
	const blocker = useBlocker({
		shouldBlockFn: ({ next }) => hasChanges() && isLeaving(next),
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
