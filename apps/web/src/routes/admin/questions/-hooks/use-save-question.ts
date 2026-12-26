import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { orpc } from "@/lib/orpc";

export function useSaveQuestion({ subtestId, onSuccess }: { subtestId?: number; onSuccess: () => void }) {
	const queryClient = useQueryClient();
	const [unattachedQuestionId, setUnattachedQuestionId] = useState<number>();

	const addQuestionToSubtestMutation = useMutation(
		orpc.admin.tryout.questionsBulk.addQuestionToSubtest.mutationOptions({
			onSuccess: () => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
			},
		}),
	);

	const createMutation = useMutation(
		orpc.admin.tryout.questions.create.mutationOptions({
			onSuccess: async (result) => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.questions.list.key() });
				if (subtestId) {
					try {
						await addQuestionToSubtestMutation.mutateAsync({ subtestId, questionId: result.id });
					} catch {
						// The question is saved either way. Saving the form again would create it a second time.
						setUnattachedQuestionId(result.id);
						return;
					}
				}
				onSuccess();
			},
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.tryout.questions.update.mutationOptions({
			onSuccess: async () => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.content.listPracticeQuestions.key() });
				void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
				// Leaving the form earlier would show the old question, and editing again would start from it.
				await queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
				onSuccess();
			},
		}),
	);

	return { createMutation, updateMutation, addQuestionToSubtestMutation, unattachedQuestionId };
}
