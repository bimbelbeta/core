import { useIsMutating, useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { updateUserAnswer } from "../-utils/answers";
import { useExamQuestions } from "./use-exam-questions";

export function useToggleRaguRagu() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const queryClient = useQueryClient();
	const { currentQuestion } = useExamQuestions();
	const findQueryKey = orpc.tryout.find.queryKey({ input: { id: tryoutId } });
	const mutationKey = orpc.tryout.toggleRaguRagu.mutationKey();
	const isPending = useIsMutating({ mutationKey }) > 0;

	const flipDoubtful = (questionId: number) =>
		queryClient.setQueryData(findQueryKey, (attempt) =>
			updateUserAnswer(attempt, questionId, (userAnswer) => ({ ...userAnswer, isDoubtful: !userAnswer.isDoubtful })),
		);

	const mutation = useMutation(
		orpc.tryout.toggleRaguRagu.mutationOptions({
			scope: { id: `tryout-ragu-ragu-${tryoutId}` },
			onMutate: async ({ questionId }) => {
				await queryClient.cancelQueries({ queryKey: findQueryKey });
				flipDoubtful(questionId);
			},
			onError: (_error, { questionId }) => flipDoubtful(questionId),
		}),
	);

	const states = useMutationState({
		filters: { mutationKey },
		select: ({ state }) => ({
			status: state.status,
			error: state.error,
			questionId:
				state.variables && typeof state.variables === "object" && "questionId" in state.variables
					? state.variables.questionId
					: undefined,
		}),
	});
	const latest = states.at(-1);
	const error = latest && latest.status === "error" && latest.questionId === currentQuestion?.id ? latest.error : null;

	const toggleRaguRagu = () => {
		if (!currentQuestion || queryClient.isMutating({ mutationKey }) > 0) return;
		mutation.mutate({ tryoutId, questionId: currentQuestion.id });
	};

	return { toggleRaguRagu, isPending, error };
}
