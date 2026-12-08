import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { orpc } from "@/lib/orpc";

type ContentProgressKind = "note" | "practiceQuestions";

export function useContentWithProgress(contentId: number, kind: ContentProgressKind) {
	const queryClient = useQueryClient();

	const content = useQuery(
		orpc.subject.findContent.queryOptions({
			input: { contentId },
		}),
	);

	const { mutate } = useMutation(
		orpc.subject.updateProgress.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: orpc.subject.stats.key(),
				});
			},
		}),
	);

	const hasTarget = kind === "note" ? Boolean(content.data?.note) : Boolean(content.data?.practiceQuestions);

	useEffect(() => {
		if (!hasTarget) return;
		mutate(kind === "note" ? { contentId, noteCompleted: true } : { contentId, practiceQuestionsCompleted: true });
	}, [hasTarget, contentId, kind, mutate]);

	return content;
}
