import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { isValidCategory } from "./classes-constants";
import { SubjectFormDialog } from "./subject-form-dialog";

type CreateSubjectDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultCategory?: SubjectCategory | "all";
};

export function CreateSubjectDialog({ open, onOpenChange, defaultCategory }: CreateSubjectDialogProps) {
	const queryClient = useQueryClient();

	const createMutation = useMutation(
		orpc.admin.subject.create.mutationOptions({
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
		name: "",
		shortName: "",
		description: "",
		category:
			defaultCategory && defaultCategory !== "all" && isValidCategory(defaultCategory)
				? defaultCategory
				: ("" as const),
		gradeLevel: "",
	};

	return (
		<SubjectFormDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Tambah kelas"
			submitLabel="Tambah kelas"
			defaultValues={defaultValues}
			onSubmit={async (payload) => {
				await createMutation.mutateAsync(payload);
			}}
		/>
	);
}
