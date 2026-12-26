import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { orpc } from "@/lib/orpc";
import type { SubjectListItem } from "./classes-types";

type DeleteSubjectDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	subject: SubjectListItem;
};

export function DeleteSubjectDialog({ open, onOpenChange, subject }: DeleteSubjectDialogProps) {
	const queryClient = useQueryClient();

	const deleteMutation = useMutation(
		orpc.admin.subject.remove.mutationOptions({
			onSuccess: () =>
				Promise.all([
					queryClient.invalidateQueries({ queryKey: orpc.subject.key() }),
					queryClient.invalidateQueries({ queryKey: orpc.admin.subject.key() }),
				]),
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title={`Hapus kelas “${subject.name}”?`}
			description="Semua konten di kelas ini ikut terhapus. Tindakan ini tidak dapat dibatalkan."
			onConfirm={async () => {
				await deleteMutation.mutateAsync({ id: subject.id });
			}}
		/>
	);
}
