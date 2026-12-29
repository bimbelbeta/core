import type { TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
} from "@/components/ui/alert-dialog";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

/** A tryout with attempts can't be deleted, so the dialog explains why and offers to archive it instead. */
export function DeleteTryoutDialog({
	tryout,
	open,
	onOpenChange,
}: {
	tryout: { id: number; title: string; status: TryoutStatus; attemptCount: number };
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const queryClient = useQueryClient();
	const refreshTryouts = () => queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });

	// networkMode "always" fails right away offline. The default waits, then deletes unexpectedly on reconnect.
	const deleteMutation = useMutation(
		orpc.admin.tryout.remove.mutationOptions({
			networkMode: "always",
			onSuccess: refreshTryouts,
			// A student may have started since the list loaded. The new count then switches the dialog to its explanation.
			onError: refreshTryouts,
		}),
	);
	const archiveMutation = useMutation(
		orpc.admin.tryout.update.mutationOptions({ networkMode: "always", onSuccess: refreshTryouts }),
	);

	const hasAttempts = tryout.attemptCount > 0;
	const canArchive = hasAttempts && tryout.status !== "archived";

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle className="wrap-anywhere">
						{hasAttempts ? `“${tryout.title}” tidak bisa dihapus` : `Hapus “${tryout.title}”?`}
					</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>
						{!hasAttempts
							? "Tryout ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
							: canArchive
								? `Tryout ini sudah dikerjakan siswa (${formatCount(tryout.attemptCount)} percobaan). Arsipkan agar tidak bisa dimulai lagi. Siswa yang sedang mengerjakan tetap bisa selesai, nilai tetap tersimpan, dan kamu bisa menerbitkannya lagi.`
								: `Tryout ini sudah dikerjakan siswa (${formatCount(tryout.attemptCount)} percobaan). Tryout sudah diarsipkan, jadi tidak bisa dimulai lagi. Semua nilai tetap tersimpan.`}
					</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">{hasAttempts ? "Tutup" : "Batal"}</AlertDialogCancel>
					{canArchive && (
						<AlertDialogAction
							key="archive"
							size="xs"
							action={async () => {
								await archiveMutation.mutateAsync({ id: tryout.id, status: "archived" });
							}}
						>
							Arsipkan tryout
						</AlertDialogAction>
					)}
					{!hasAttempts && (
						<AlertDialogAction
							key="delete"
							size="xs"
							variant="destructive"
							action={async () => {
								await deleteMutation.mutateAsync({ id: tryout.id });
							}}
						>
							Hapus tryout
						</AlertDialogAction>
					)}
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
