import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { applyAnswer } from "../-utils/answers";
import { useTryoutStore } from "./use-tryout-store";

/** The active subtest's questions, with unsaved drafts shown over the saved answers. */
export function useExamQuestions() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const drafts = useTryoutStore((state) => state.drafts);
	const currentQuestionId = useTryoutStore((state) => state.currentQuestionId);

	const questions = (data?.currentSubtest?.questions ?? []).map((question) => {
		const draft = drafts[question.id];
		return draft && draft.input.attemptId === data?.attempt.id
			? { ...question, userAnswer: applyAnswer(question.userAnswer, draft.input) }
			: question;
	});

	const currentQuestionIndex = Math.max(
		questions.findIndex((question) => question.id === currentQuestionId),
		0,
	);

	return { questions, currentQuestion: questions[currentQuestionIndex], currentQuestionIndex };
}
