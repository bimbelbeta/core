import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { orpc } from "@/lib/orpc";

interface DeleteProgramAlertProps {
	id: number;
	onSuccess: () => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function DeleteProgramAlert({ id, onSuccess, open, onOpenChange }: DeleteProgramAlertProps) {
	const { mutate: deleteProgram, isPending: isDeleting } = useMutation(
		orpc.admin.university.universityPrograms.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Program studi berhasil dihapus");
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title="Hapus Program Studi?"
			description="Anda yakin ingin menghapus program studi dari universitas ini? Tindakan ini tidak dapat dibatalkan."
			isPending={isDeleting}
			onConfirm={() => deleteProgram({ id })}
		/>
	);
}
