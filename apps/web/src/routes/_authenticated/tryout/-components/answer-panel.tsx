import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { AnswerPanelView } from "@/components/shared/question-exam-view";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function AnswerPanel() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const { currentQuestion } = useExamQuestions();
	const setDraft = useTryoutStore((state) => state.setDraft);
	const isSavingEssay = useTryoutStore((state) => currentQuestion !== undefined && currentQuestion.id in state.drafts);

	if (!data || !currentQuestion) return null;

	const { id: questionId, type, choices, userAnswer } = currentQuestion;
	const attemptId = data.attempt.id;
	const selectedComplexIds = userAnswer.selectedChoiceIds ?? [];

	return (
		<AnswerPanelView
			questionKey={questionId}
			type={type}
			choices={choices}
			selectedChoiceId={userAnswer.selectedChoiceId}
			selectedChoiceIds={selectedComplexIds}
			essayAnswer={userAnswer.essayAnswer ?? ""}
			isSavingEssay={isSavingEssay}
			onSelectChoice={(choiceId) =>
				setDraft({ tryoutId, attemptId, questionId, answerType: "choice", selectedChoiceId: choiceId }, userAnswer)
			}
			onToggleComplexChoice={(choiceId) =>
				setDraft(
					{
						tryoutId,
						attemptId,
						questionId,
						answerType: "complex",
						selectedChoiceIds: selectedComplexIds.includes(choiceId)
							? selectedComplexIds.filter((id) => id !== choiceId)
							: [...selectedComplexIds, choiceId],
					},
					userAnswer,
				)
			}
			onEssayChange={(essayAnswer) =>
				setDraft({ tryoutId, attemptId, questionId, answerType: "essay", essayAnswer }, userAnswer)
			}
		/>
	);
}
