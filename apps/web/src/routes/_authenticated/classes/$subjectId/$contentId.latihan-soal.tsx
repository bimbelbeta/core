import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import {
	evaluatePracticeAnswer,
	INITIAL_PRACTICE_ANSWER_STATE,
	PracticeQuestion,
} from "@/components/classes/practice-question";
import type { PracticeAnswerState, PracticeQuestionData } from "@/components/classes/practice-question";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useContentWithProgress } from "@/hooks/use-content-progress";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId/latihan-soal")({
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const content = useContentWithProgress(contentId, "practiceQuestions");

	if (content.isPending) {
		return (
			<div className="space-y-4" aria-busy>
				<div className="flex h-7.5 items-center">
					<Skeleton className="h-6 w-72 max-w-full" />
				</div>
				<hr />
				<div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 sm:px-4">
					<div className="min-w-44 flex-1 space-y-2">
						<Skeleton className="h-4 w-40" />
						<Skeleton className="h-2 w-full" />
					</div>
					<Skeleton className="h-9 w-36" />
				</div>
				{Array.from({ length: 3 }).map((_, i) => (
					// eslint-disable-next-line react/no-array-index-key -- skeleton items
					<div key={i.toString()} className="flex flex-col rounded-lg border p-4">
						<div className="flex h-6 items-center">
							<Skeleton className="h-3.5 w-20" />
						</div>
						<div className="mt-4 space-y-2">
							<div className="flex h-5 items-center">
								<Skeleton className="h-4 w-full" />
							</div>
							<div className="flex h-5 items-center">
								<Skeleton className="h-4 w-3/4" />
							</div>
						</div>
						<div className="mt-4 space-y-2">
							<Skeleton className="h-14 w-full" />
							<Skeleton className="h-14 w-full" />
						</div>
						<div className="mt-4 flex gap-2">
							<Skeleton className="h-9 w-36" />
							<Skeleton className="h-9 w-40" />
						</div>
					</div>
				))}
			</div>
		);
	}

	if (content.isLoadingError) {
		return <ErrorState title="Latihan soal gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const questions = content.data.practiceQuestions?.questions ?? [];

	return (
		<div className="space-y-4">
			<Typography variant="page" as="h1">
				{content.data.title}
			</Typography>

			<hr />

			{questions.length > 0 ? (
				<PracticeQuizSession key={contentId} questions={questions} />
			) : (
				<EmptyState
					title="Belum ada latihan soal"
					desc="Latihan soal untuk materi ini akan muncul di sini setelah tersedia."
				/>
			)}
		</div>
	);
}

function PracticeQuizSession({ questions }: { questions: PracticeQuestionData[] }) {
	const [answerStates, setAnswerStates] = useState<Record<number, PracticeAnswerState>>({});

	const updateQuestionState = (questionId: number, updater: (current: PracticeAnswerState) => PracticeAnswerState) => {
		setAnswerStates((previous) => {
			const current = previous[questionId] ?? INITIAL_PRACTICE_ANSWER_STATE;
			return {
				...previous,
				[questionId]: updater(current),
			};
		});
	};

	const totalQuestions = questions.length;
	const stateValues = questions.map((item) => answerStates[item.questionId] ?? INITIAL_PRACTICE_ANSWER_STATE);
	const answeredCount = stateValues.filter((state) => state.isChecked).length;
	const correctCount = stateValues.filter((state) => state.isChecked && state.isCorrect).length;
	const hasAnyInteraction = stateValues.some(
		(state) =>
			state.isChecked ||
			state.isExplanationOpen ||
			state.selectedChoiceId !== null ||
			state.selectedChoiceIds.length > 0 ||
			state.essayAnswer.length > 0,
	);

	return (
		<div className="space-y-4">
			<div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 sm:px-4">
				<div className="min-w-44 flex-1">
					<Progress
						value={answeredCount}
						min={0}
						max={totalQuestions}
						aria-label="Progres latihan soal"
						getValueLabel={() => `${answeredCount}/${totalQuestions} dijawab · ${correctCount} benar`}
					>
						<Typography weight="medium" tabularNums>
							{answeredCount}/{totalQuestions} dijawab · {correctCount} benar
						</Typography>
						<ProgressTrack>
							<ProgressIndicator />
						</ProgressTrack>
					</Progress>
				</div>
				<Button
					variant="outline"
					size="sm"
					className="touch-manipulation"
					disabled={!hasAnyInteraction}
					onClick={() => setAnswerStates({})}
				>
					<ArrowCounterClockwiseIcon />
					Ulangi latihan
				</Button>
			</div>

			{questions.map((practiceQuestion, index) => {
				const state = answerStates[practiceQuestion.questionId] ?? INITIAL_PRACTICE_ANSWER_STATE;
				return (
					<PracticeQuestion
						key={practiceQuestion.questionId}
						questionNumber={index + 1}
						totalQuestions={totalQuestions}
						item={practiceQuestion}
						state={state}
						onSelectChoice={(choiceId) =>
							updateQuestionState(practiceQuestion.questionId, (current) =>
								current.isChecked ? current : { ...current, selectedChoiceId: choiceId },
							)
						}
						onToggleComplexChoice={(choiceId) =>
							updateQuestionState(practiceQuestion.questionId, (current) => {
								if (current.isChecked) return current;
								const selectedChoiceIds = current.selectedChoiceIds.includes(choiceId)
									? current.selectedChoiceIds.filter((id) => id !== choiceId)
									: [...current.selectedChoiceIds, choiceId];
								return { ...current, selectedChoiceIds };
							})
						}
						onEssayChange={(value) =>
							updateQuestionState(practiceQuestion.questionId, (current) =>
								current.isChecked ? current : { ...current, essayAnswer: value },
							)
						}
						onCheck={() =>
							updateQuestionState(practiceQuestion.questionId, (current) => {
								if (current.isChecked) return current;
								return {
									...current,
									isChecked: true,
									isCorrect: evaluatePracticeAnswer(practiceQuestion, current),
									isExplanationOpen: true,
								};
							})
						}
						onExplanationOpenChange={(open) =>
							updateQuestionState(practiceQuestion.questionId, (current) => ({
								...current,
								isExplanationOpen: open,
							}))
						}
					/>
				);
			})}
		</div>
	);
}
