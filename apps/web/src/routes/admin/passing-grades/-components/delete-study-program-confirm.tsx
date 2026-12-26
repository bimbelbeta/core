import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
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
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				onClose();
			},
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
