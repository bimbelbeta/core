import { ORPCError } from "@orpc/client";
import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { applyAnswer, updateUserAnswer } from "../-utils/answers";
import type { SaveAnswerInput } from "../-utils/answers";
import { useTryoutStore } from "./use-tryout-store";

const SAVE_DELAY_MS = 300;
const MAX_SERVER_ERROR_RETRIES = 3;

function isConnectionError(error: Error) {
	return !(error instanceof ORPCError) || [429, 502, 503, 504].includes(error.status);
}

/**
 * Sends every draft answer to the server shortly after it changes.
 *
 * Saves run one at a time, so an older answer never overwrites a newer one. A lost connection is retried until it
 * recovers; the draft stays on screen meanwhile.
 */
export function useAnswerAutosave(tryoutId: number) {
	const queryClient = useQueryClient();
	const drafts = useTryoutStore((state) => state.drafts);
	const clearDraft = useTryoutStore((state) => state.clearDraft);
	const sentDrafts = useRef(new WeakSet<SaveAnswerInput>());
	const queryKey = orpc.tryout.find.queryKey({ input: { id: tryoutId } });

	const { mutate } = useMutation(
		orpc.tryout.saveAnswer.mutationOptions({
			scope: { id: `tryout-answers-${tryoutId}` },
			networkMode: "always",
			retry: (retryCount, error) =>
				isConnectionError(error) ||
				(error instanceof ORPCError && error.status >= 500 && retryCount < MAX_SERVER_ERROR_RETRIES),
			retryDelay: (retryCount) => Math.min(1000 * 2 ** retryCount, 5000),
			onMutate: () => queryClient.cancelQueries({ queryKey }),
			onSuccess: (_data, input) => {
				queryClient.setQueryData(queryKey, (attempt) =>
					updateUserAnswer(attempt, input.questionId, (userAnswer) => applyAnswer(userAnswer, input)),
				);
				clearDraft(input);
			},
			onError: (error, input) => {
				clearDraft(input);
				toast.error(`Gagal menyimpan jawaban: ${error.message}`);
			},
		}),
	);

	const saveDrafts = useEffectEvent(() => {
		for (const draft of Object.values(useTryoutStore.getState().drafts)) {
			if (sentDrafts.current.has(draft)) continue;
			sentDrafts.current.add(draft);
			mutate(draft);
		}
	});

	useEffect(() => {
		const timer = setTimeout(() => saveDrafts(), SAVE_DELAY_MS);
		return () => clearTimeout(timer);
	}, [drafts]);

	useEffect(() => () => saveDrafts(), []);

	const isReconnecting = useMutationState({
		filters: { mutationKey: orpc.tryout.saveAnswer.mutationKey(), status: "pending" },
		select: ({ state }) => state.failureReason !== null && isConnectionError(state.failureReason),
	}).some(Boolean);

	return { isReconnecting };
}
