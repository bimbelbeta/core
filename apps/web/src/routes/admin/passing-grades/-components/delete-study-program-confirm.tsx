import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function DeleteStudyProgramConfirm({
	program,
	onClose,
}: {
	program: { id: number; name: string } | null;
	onClose: () => void;
}) {
	const queryClient = useQueryClient();

	const deleteStudyProgram = useMutation(
		orpc.admin.university.studyPrograms.remove.mutationOptions({
			onSuccess: () => {
				if (program) toast.success(`${program.name} dihapus dari semua universitas`);
				void queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				onClose();
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	return (
		<AdminDeleteConfirm
			open={program !== null}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			title={program ? `Hapus “${program.name}” secara permanen?` : "Hapus program studi?"}
			description="Program studi ini akan dihapus dari daftar utama dan dari semua universitas yang menautkannya, beserta seluruh data passing grade tahunannya. Tindakan ini tidak dapat dibatalkan."
			confirmLabel="Hapus program studi"
			onConfirm={async () => {
				if (program) await deleteStudyProgram.mutateAsync({ id: program.id });
			}}
		/>
	);
}
