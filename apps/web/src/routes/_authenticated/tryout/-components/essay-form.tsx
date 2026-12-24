import { CheckIcon } from "@phosphor-icons/react";
import { useParams } from "@tanstack/react-router";
import { Textarea } from "@/components/ui/textarea";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useTryoutStore } from "../-hooks/use-tryout-store";

const MAX_CHARACTERS = 15;

export function EssayForm() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { currentQuestion } = useExamQuestions();
	const setDraft = useTryoutStore((state) => state.setDraft);
	const isSaving = useTryoutStore((state) => currentQuestion !== undefined && currentQuestion.id in state.drafts);

	if (!currentQuestion) return null;

	const value = currentQuestion.userAnswer.essayAnswer ?? "";

	return (
		<div className="flex flex-col gap-1.5">
			<Textarea
				aria-label="Jawaban"
				placeholder="Tuliskan jawabanmu di sini"
				value={value}
				maxLength={MAX_CHARACTERS}
				onChange={(event) =>
					setDraft({
						tryoutId,
						questionId: currentQuestion.id,
						answerType: "essay",
						essayAnswer: event.target.value.trimStart(),
					})
				}
				className="min-h-37.5"
			/>
			<div className="text-muted-foreground flex items-center justify-between text-xs">
				<span className="tabular-nums">
					{value.length}/{MAX_CHARACTERS} karakter
				</span>
				{isSaving ? (
					<span>Menyimpan...</span>
				) : value ? (
					<span className="flex items-center gap-1">
						<CheckIcon className="size-3.5" weight="bold" />
						Tersimpan
					</span>
				) : null}
			</div>
		</div>
	);
}
