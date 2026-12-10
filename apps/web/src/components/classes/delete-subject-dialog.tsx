import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries();
				onOpenChange(false);
			},
			onError: (error) => {
				toast.error(error.message || "Gagal menghapus kelas");
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title={`Hapus Subject "${subject.name}"?`}
			description="Tindakan ini tidak dapat dibatalkan. Semua konten yang terkait dengan subject ini juga akan dihapus."
			isPending={deleteMutation.isPending}
			onConfirm={() => deleteMutation.mutate({ id: subject.id })}
		/>
	);
}
