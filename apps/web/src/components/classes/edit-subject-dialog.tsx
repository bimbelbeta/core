import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "@/components/ui/toast";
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
				queryClient.invalidateQueries();
				onOpenChange(false);
			},
			onError: (error) => {
				toast.error(error.message || "Gagal memperbarui kelas");
			},
		}),
	);

	const defaultValues = useMemo(
		() => ({
			name: subject.name,
			shortName: subject.shortName,
			description: subject.description ?? "",
			category: isValidCategory(subject.category) ? subject.category : ("" as const),
			gradeLevel: subject.gradeLevel?.toString() ?? "",
		}),
		[subject],
	);

	return (
		<SubjectFormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Edit Subject"
			description="Perbarui informasi kelas."
			defaultValues={defaultValues}
			isPending={updateMutation.isPending}
			onSubmit={(payload) => updateMutation.mutate({ id: subject.id, ...payload })}
		/>
	);
}
