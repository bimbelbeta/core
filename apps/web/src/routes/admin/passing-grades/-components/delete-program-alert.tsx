import { useMutation } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";

interface DeleteProgramAlertProps {
	id: number;
	onSuccess: () => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function DeleteProgramAlert({ id, onSuccess, open, onOpenChange }: DeleteProgramAlertProps) {
	const { mutateAsync: deleteProgram } = useMutation(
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
			onConfirm={() => deleteProgram({ id })}
		/>
	);
}
