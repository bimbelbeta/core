import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";
import { isValidCategory } from "./classes-constants";
import type { SubjectListItem } from "./classes-types";
import { SubjectFormDialog } from "./subject-form-dialog";

type EditSubjectDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	subject: SubjectListItem;
};

export function EditSubjectDialog({ open, onOpenChange, subject }: EditSubjectDialogProps) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();

	const updateMutation = useMutation(
		orpc.admin.subject.update.mutationOptions({
			onSuccess: async () => {
				await Promise.all([
					queryClient.invalidateQueries({ queryKey: orpc.subject.key() }),
					queryClient.invalidateQueries({ queryKey: orpc.admin.subject.key() }),
				]);
				await showDone("Kelas diperbarui");
				onOpenChange(false);
			},
		}),
	);

	const defaultValues = {
		name: subject.name,
		shortName: subject.shortName,
		description: subject.description ?? "",
		category: isValidCategory(subject.category) ? subject.category : ("" as const),
		gradeLevel: subject.gradeLevel?.toString() ?? "",
	};

	return (
		<SubjectFormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Edit kelas"
			submitLabel="Simpan perubahan"
			defaultValues={defaultValues}
			isDone={isDone}
			error={updateMutation.error}
			onSubmit={async (payload) => {
				await updateMutation.mutateAsync({ id: subject.id, ...payload });
			}}
		/>
	);
}
