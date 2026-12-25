import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { orpc } from "@/lib/orpc";

type ContentProgressKind = "video" | "note" | "practiceQuestions";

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
				void queryClient.invalidateQueries({
					queryKey: orpc.subject.stats.key(),
				});
				void queryClient.invalidateQueries({
					queryKey: orpc.subject.listContent.key(),
				});
				void queryClient.invalidateQueries({
					queryKey: orpc.tryout.weakestSubtests.key(),
				});
			},
		}),
	);

	const hasTarget =
		kind === "video"
			? Boolean(content.data?.video)
			: kind === "note"
				? Boolean(content.data?.note)
				: Boolean(content.data?.practiceQuestions);

	useEffect(() => {
		if (!hasTarget) return;
		const payload =
			kind === "video"
				? { contentId, videoCompleted: true }
				: kind === "note"
					? { contentId, noteCompleted: true }
					: { contentId, practiceQuestionsCompleted: true };
		mutate(payload);
	}, [hasTarget, contentId, kind, mutate]);

	return content;
}
