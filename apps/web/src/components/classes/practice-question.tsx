import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { CheckCircleIcon, CheckIcon, EyeIcon, EyeSlashIcon, XCircleIcon } from "@phosphor-icons/react";
import type { AnswerChoiceFeedback } from "@/components/shared/question-exam-view";
import { AnswerPanelView } from "@/components/shared/question-exam-view";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Typography } from "@/components/ui/typography";
import { hasTiptapContent } from "@/lib/content-text";

export interface PracticeQuestionChoice {
	id: number;
	code: string;
	content: string;
	isCorrect: boolean;
}

export interface PracticeQuestionData {
	questionId: number;
	type: QuestionType;
	question: unknown;
	discussion: unknown;
	essayCorrectAnswer: string | null;
	answers: PracticeQuestionChoice[];
}

export interface PracticeAnswerState {
	selectedChoiceId: number | null;
	selectedChoiceIds: number[];
	essayAnswer: string;
	isChecked: boolean;
	isCorrect: boolean | null;
	isExplanationOpen: boolean;
}

export const INITIAL_PRACTICE_ANSWER_STATE: PracticeAnswerState = {
	selectedChoiceId: null,
	selectedChoiceIds: [],
	essayAnswer: "",
	isChecked: false,
	isCorrect: null,
	isExplanationOpen: false,
};

function normalizeEssay(answer: string | null) {
	return answer?.trim().toLowerCase() ?? "";
}

export function hasPracticeAnswer(type: QuestionType, state: PracticeAnswerState): boolean {
	if (type === "essay") return state.essayAnswer.trim().length > 0;
	if (type === "multiple_choice_complex") return state.selectedChoiceIds.length > 0;
	return state.selectedChoiceId !== null;
}

export function evaluatePracticeAnswer(item: PracticeQuestionData, state: PracticeAnswerState): boolean {
	if (item.type === "essay") {
		const userEssay = normalizeEssay(state.essayAnswer);
		return userEssay.length > 0 && userEssay === normalizeEssay(item.essayCorrectAnswer);
	}

	const correctChoiceIds = item.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
	if (correctChoiceIds.length === 0) return false;

	if (item.type === "multiple_choice_complex") {
		const selectedSet = new Set(state.selectedChoiceIds);
		return selectedSet.size === correctChoiceIds.length && correctChoiceIds.every((id) => selectedSet.has(id));
	}

	return state.selectedChoiceId !== null && correctChoiceIds.includes(state.selectedChoiceId);
}

function buildChoiceFeedback(
	item: PracticeQuestionData,
	state: PracticeAnswerState,
): Record<number, AnswerChoiceFeedback> {
	if (!state.isChecked || item.type === "essay") return {};

	const selectedSet = new Set(
		item.type === "multiple_choice_complex"
			? state.selectedChoiceIds
			: state.selectedChoiceId === null
				? []
				: [state.selectedChoiceId],
	);
	const feedback: Record<number, AnswerChoiceFeedback> = {};

	for (const answer of item.answers) {
		const isSelected = selectedSet.has(answer.id);
		if (answer.isCorrect) {
			feedback[answer.id] = isSelected ? "correct" : "missed";
		} else if (isSelected) {
			feedback[answer.id] = "incorrect";
		}
	}

	return feedback;
}

export function PracticeQuestion({
	questionNumber,
	totalQuestions,
	item,
	state,
	onSelectChoice,
	onToggleComplexChoice,
	onEssayChange,
	onCheck,
	onExplanationOpenChange,
}: {
	questionNumber: number;
	totalQuestions: number;
	item: PracticeQuestionData;
	state: PracticeAnswerState;
	onSelectChoice: (choiceId: number) => void;
	onToggleComplexChoice: (choiceId: number) => void;
	onEssayChange: (value: string) => void;
	onCheck: () => void;
	onExplanationOpenChange: (open: boolean) => void;
}) {
	const canCheck = !state.isChecked && hasPracticeAnswer(item.type, state);
	const choiceFeedback = buildChoiceFeedback(item, state);
	const essayFeedback =
		state.isChecked && item.type === "essay" ? (state.isCorrect ? "correct" : "incorrect") : undefined;
	const correctAnswers = item.answers.filter((answer) => answer.isCorrect);
	const hasDiscussion = hasTiptapContent(item.discussion);

	return (
		<article className="flex flex-col rounded-lg border p-4">
			<div className="flex min-h-6 items-center justify-between gap-2">
				<Typography weight="medium" tone="muted" tabularNums>
					Soal {questionNumber}/{totalQuestions}
				</Typography>
				<div aria-live="polite" className="flex min-h-6 items-center">
					{state.isChecked &&
						(state.isCorrect ? (
							<Badge variant="success">
								<CheckCircleIcon weight="fill" aria-hidden="true" />
								Benar
							</Badge>
						) : (
							<Badge variant="danger">
								<XCircleIcon weight="fill" aria-hidden="true" />
								Salah
							</Badge>
						))}
				</div>
			</div>

			<div className="mt-4 min-w-0 wrap-break-word">
				<TiptapRenderer content={item.question} />
			</div>

			<div className="mt-4 min-w-0">
				<AnswerPanelView
					questionKey={item.questionId}
					type={item.type}
					choices={item.answers}
					selectedChoiceId={state.selectedChoiceId}
					selectedChoiceIds={state.selectedChoiceIds}
					essayAnswer={state.essayAnswer}
					showSavedEssayStatus={false}
					disabled={state.isChecked}
					choiceFeedback={choiceFeedback}
					essayFeedback={essayFeedback}
					essayMaxLength={null}
					onSelectChoice={onSelectChoice}
					onToggleComplexChoice={onToggleComplexChoice}
					onEssayChange={onEssayChange}
				/>
			</div>

			<Collapsible open={state.isExplanationOpen} onOpenChange={onExplanationOpenChange} className="mt-4">
				<div className="flex flex-wrap items-center gap-2">
					{!state.isChecked && (
						<Button size="sm" className="touch-manipulation" disabled={!canCheck} onClick={onCheck}>
							<CheckIcon />
							Periksa jawaban
						</Button>
					)}
					<CollapsibleTrigger
						render={<Button variant="outline-secondary" size="sm" className="group touch-manipulation" />}
					>
						<EyeIcon className="group-data-open:hidden" />
						<EyeSlashIcon className="hidden group-data-open:block" />
						<span className="inline-grid text-left">
							<span className="col-start-1 row-start-1 group-data-open:invisible">Lihat pembahasan</span>
							<span className="invisible col-start-1 row-start-1 group-data-open:visible">Sembunyikan pembahasan</span>
						</span>
					</CollapsibleTrigger>
				</div>
				<CollapsibleContent>
					<div className="bg-muted/40 mt-4 space-y-3 rounded-md border p-3 text-sm sm:p-4">
						<div className="space-y-1.5">
							<Typography weight="medium" variant="body" as="p">
								Kunci jawaban
							</Typography>
							{item.type === "essay" ? (
								item.essayCorrectAnswer ? (
									<Typography tone="success" weight="medium">
										{item.essayCorrectAnswer}
									</Typography>
								) : (
									<Typography tone="muted">Jawaban benar belum ditandai.</Typography>
								)
							) : correctAnswers.length > 0 ? (
								<div className="space-y-1">
									{correctAnswers.map((answer) => (
										<Typography key={answer.id} tone="success" weight="medium" className="wrap-break-word">
											{answer.code}. {answer.content}
										</Typography>
									))}
								</div>
							) : (
								<Typography tone="muted">Jawaban benar belum ditandai.</Typography>
							)}
						</div>

						{hasDiscussion && (
							<div className="border-t pt-3">
								<Typography weight="medium" variant="body" as="p" className="mb-1.5">
									Pembahasan
								</Typography>
								<TiptapRenderer content={item.discussion} />
							</div>
						)}
					</div>
				</CollapsibleContent>
			</Collapsible>
		</article>
	);
}
