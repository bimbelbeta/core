import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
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
				void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
				void queryClient.invalidateQueries({ queryKey: orpc.admin.subject.key() });
				onOpenChange(false);
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title={`Hapus Subject "${subject.name}"?`}
			description="Tindakan ini tidak dapat dibatalkan. Semua konten yang terkait dengan subject ini juga akan dihapus."
			onConfirm={async () => {
				await deleteMutation.mutateAsync({ id: subject.id });
			}}
		/>
	);
}
