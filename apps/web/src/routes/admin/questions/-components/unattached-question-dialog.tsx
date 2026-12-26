import { ActionError } from "@/components/ui/action-error";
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

/** Shown when a new question was saved but could not be added to its subtest. */
export function UnattachedQuestionDialog({
	questionId,
	error,
	isRetrying,
	onRetry,
	onClose,
}: {
	questionId: number;
	error: Error | null;
	isRetrying: boolean;
	onRetry: () => void;
	onClose: () => void;
}) {
	return (
		<AlertDialog open onOpenChange={(open) => !open && onClose()}>
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle>Soal belum masuk ke subtest</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>
						Soal #{questionId} sudah tersimpan di bank soal. Coba lagi, atau tambahkan nanti dari halaman subtest.
					</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<ActionError error={error} />
					<AlertDialogCancel size="xs">Kembali ke subtest</AlertDialogCancel>
					<Button size="xs" isPending={isRetrying} onClick={onRetry}>
						Coba lagi
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
