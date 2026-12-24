import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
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

	const updateMutation = useMutation(
		orpc.admin.subject.update.mutationOptions({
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
			onSubmit={async (payload) => {
				await updateMutation.mutateAsync({ id: subject.id, ...payload });
			}}
		/>
	);
}
