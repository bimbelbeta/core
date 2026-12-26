import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDone } from "@/components/ui/use-done";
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
	const [isDone, showDone] = useDone();

	const createMutation = useMutation(
		orpc.admin.subject.create.mutationOptions({
			onSuccess: async () => {
				await Promise.all([
					queryClient.invalidateQueries({ queryKey: orpc.subject.key() }),
					queryClient.invalidateQueries({ queryKey: orpc.admin.subject.key() }),
				]);
				await showDone("Kelas ditambahkan");
				onOpenChange(false);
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
			onOpenChange={(nextOpen) => {
				if (!nextOpen) createMutation.reset();
				onOpenChange(nextOpen);
			}}
			title="Tambah kelas"
			submitLabel="Tambah kelas"
			defaultValues={defaultValues}
			isDone={isDone}
			error={createMutation.error}
			onSubmit={async (payload) => {
				await createMutation.mutateAsync(payload);
			}}
		/>
	);
}
