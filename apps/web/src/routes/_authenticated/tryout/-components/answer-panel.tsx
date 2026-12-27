import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Checkbox } from "@/components/ui/checkbox";
import { Item } from "@/components/ui/item";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import type { TryoutQuestion } from "../-utils/answers";
import { EssayForm } from "./essay-form";

type Choice = TryoutQuestion["choices"][number];

export function AnswerPanel() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const { currentQuestion } = useExamQuestions();
	const setDraft = useTryoutStore((state) => state.setDraft);

	if (!data || !currentQuestion) return null;

	const { id: questionId, type, choices, userAnswer } = currentQuestion;
	const attemptId = data.attempt.id;
	const selectedComplexIds = userAnswer.selectedChoiceIds ?? [];

	const handleToggleComplexCorrect = (choiceId: number) => {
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
		);
	};

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div
				key={questionId}
				className={cn(
					"enter-fade flex flex-col gap-2",
					type === "multiple_choice_complex" && "min-h-0 flex-1 overflow-y-auto pr-1",
				)}
			>
				{type === "multiple_choice" ? (
					<RadioGroup
						aria-label="Pilih satu jawaban"
						value={userAnswer.selectedChoiceId === null ? null : String(userAnswer.selectedChoiceId)}
						onValueChange={(nextValue) => {
							if (!nextValue) return;
							setDraft(
								{ tryoutId, attemptId, questionId, answerType: "choice", selectedChoiceId: Number(nextValue) },
								userAnswer,
							);
						}}
					>
						{choices.map((choice) => (
							<AnswerOption
								key={choice.id}
								choiceId={choice.id}
								code={choice.code}
								content={choice.content}
								selected={userAnswer.selectedChoiceId === choice.id}
							/>
						))}
					</RadioGroup>
				) : type === "multiple_choice_complex" ? (
					<ComplexAnswerOptions
						choices={choices}
						selectedIds={new Set(selectedComplexIds)}
						onToggle={handleToggleComplexCorrect}
					/>
				) : (
					<EssayForm />
				)}
			</div>
		</div>
	);
}

function ComplexAnswerOptions({
	choices,
	selectedIds,
	onToggle,
}: {
	choices: Choice[];
	selectedIds: Set<number>;
	onToggle: (choiceId: number) => void;
}) {
	return (
		<fieldset className="flex flex-col gap-3">
			<legend className="mb-3 text-sm font-medium">Pilih semua jawaban yang benar</legend>
			{choices.map((choice) => {
				const isSelected = selectedIds.has(choice.id);
				return (
					<Item
						key={choice.id}
						variant="outline"
						selected={isSelected}
						size="lg"
						className="relative w-full cursor-(--cursor-interactive) touch-manipulation flex-nowrap items-start justify-between text-left"
						render={(props) => <label {...props}>{props.children}</label>}
					>
						<span className="min-w-0 flex-1 break-words whitespace-normal">{choice.content}</span>
						<Checkbox
							variant="lg"
							checked={isSelected}
							onCheckedChange={() => onToggle(choice.id)}
							className="shrink-0"
						/>
					</Item>
				);
			})}
		</fieldset>
	);
}

function AnswerOption({
	choiceId,
	code,
	content,
	selected,
}: {
	choiceId: number;
	code: string;
	content: string;
	selected: boolean;
}) {
	return (
		<Item
			variant="outline"
			selected={selected}
			size="lg"
			className="w-full cursor-(--cursor-interactive) touch-manipulation flex-nowrap text-start"
			render={(props) => <Radio {...props} data-slot="radio" value={String(choiceId)} />}
		>
			<span
				className={cn(
					"border-foreground/20 shrink-0 rounded-xs border px-2.5 py-0.5 text-sm font-medium transition-colors duration-100",
					selected && "bg-primary text-primary-foreground",
				)}
			>
				{code}
			</span>
			<span className="min-w-0 flex-1 break-words whitespace-normal">{content}</span>
		</Item>
	);
}
