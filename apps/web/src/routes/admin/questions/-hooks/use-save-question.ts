import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function useSaveQuestion({ subtestId, onSuccess }: { subtestId?: number; onSuccess: () => void }) {
	const queryClient = useQueryClient();

	const addQuestionToSubtestMutation = useMutation(
		orpc.admin.tryout.questionsBulk.addQuestionToSubtest.mutationOptions({
			onSuccess: () => {
				toast.success("Soal berhasil ditambahkan ke subtest");
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
			},
			onError: (err) => toast.error(`Soal belum masuk ke subtest, tetapi ada di bank soal. ${getErrorMessage(err)}`),
		}),
	);

	const createMutation = useMutation(
		orpc.admin.tryout.questions.create.mutationOptions({
			onSuccess: async (result) => {
				toast.success("Soal berhasil dibuat");
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.questions.list.key() });
				if (subtestId) {
					// The question is saved either way. Staying on the form after a failure would create it again on the next try.
					await addQuestionToSubtestMutation.mutateAsync({ subtestId, questionId: result.id }).catch(() => {});
				}
				onSuccess();
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.tryout.questions.update.mutationOptions({
			onSuccess: async () => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.content.listPracticeQuestions.key() });
				void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
				// Leaving the form earlier would show the old question, and editing again would start from it.
				await queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
				toast.success("Soal berhasil diperbarui");
				onSuccess();
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	return { createMutation, updateMutation };
}
