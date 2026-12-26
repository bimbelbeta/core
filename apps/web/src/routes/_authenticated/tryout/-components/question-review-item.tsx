import { CaretDownIcon, CheckIcon, CheckSquareIcon, SquareIcon, XCircleIcon } from "@phosphor-icons/react";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Typography } from "@/components/ui/typography";
import { extractTextFromTiptap, hasTiptapContent } from "@/lib/content-text";
import type { BodyOutputs } from "@/lib/orpc";
import { cn } from "@/lib/utils";

type ReviewQuestion = BodyOutputs["tryout"]["review"]["questions"][number];

function normalizeEssay(answer: string | null) {
	return answer?.trim().toLowerCase() ?? "";
}

function isAnsweredCorrectly(question: ReviewQuestion) {
	const correctChoiceIds = question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id);

	if (question.type === "essay") {
		const answer = normalizeEssay(question.userAnswer.essayAnswer);
		return answer.length > 0 && answer === normalizeEssay(question.essayCorrectAnswer);
	}

	if (question.type === "multiple_choice_complex") {
		const selectedChoiceIds = new Set(question.userAnswer.selectedChoiceIds ?? []);
		return (
			correctChoiceIds.length > 0 &&
			selectedChoiceIds.size === correctChoiceIds.length &&
			correctChoiceIds.every((id) => selectedChoiceIds.has(id))
		);
	}

	return (
		question.userAnswer.selectedChoiceId !== null && correctChoiceIds.includes(question.userAnswer.selectedChoiceId)
	);
}

export function QuestionReviewItem({
	number,
	question,
	showVerdict = true,
	answerLabel = "Jawaban kamu",
}: {
	number: number;
	question: ReviewQuestion;
	showVerdict?: boolean;
	answerLabel?: string;
}) {
	const isCorrect = isAnsweredCorrectly(question);

	return (
		<Collapsible className="group/review flex flex-col items-center">
			<CollapsibleTrigger
				render={
					<button
						type="button"
						aria-label={`Soal ${number}, ${isCorrect ? "benar" : "salah"}`}
						className="flex w-full flex-col items-center text-left"
					/>
				}
			>
				<ReviewHeader number={number} question={question} isCorrect={isCorrect} showVerdict={showVerdict} />
			</CollapsibleTrigger>

			<CollapsibleContent className="mx-2.25 self-stretch">
				<div className="text-neutral-1000 flex flex-col gap-4 rounded-b-lg border border-t-0 border-neutral-200 bg-white px-5.5 py-4 text-xs">
					<TiptapRenderer content={question.content} />

					<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
						<UserAnswer question={question} isCorrect={isCorrect} label={answerLabel} />
						<AnswerKey question={question} />
					</div>
				</div>
			</CollapsibleContent>
		</Collapsible>
	);
}

function ReviewHeader({
	number,
	question,
	isCorrect,
	showVerdict,
}: {
	number: number;
	question: ReviewQuestion;
	isCorrect: boolean;
	showVerdict: boolean;
}) {
	const previewText = extractTextFromTiptap(question.content).replaceAll(/\s+/g, " ");

	return (
		<>
			<div
				className={cn(
					"text-neutral-1000 flex min-h-20.25 w-full items-center gap-4.5 rounded-lg px-4 py-2",
					!showVerdict ? "border border-neutral-200 bg-white" : isCorrect ? "bg-green-100" : "bg-red-100/40",
				)}
			>
				<span
					className={cn(
						"flex h-10 w-10.25 shrink-0 items-center justify-center rounded-lg border bg-white text-xl font-bold tabular-nums",
						!showVerdict
							? "border-neutral-300"
							: isCorrect
								? "border-green-200 text-green-200"
								: "border-red-200 text-red-200",
					)}
				>
					{number}
				</span>
				<div className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-medium">
					{previewText || `Soal ${number}`}
				</div>
				{!showVerdict ? (
					<CaretDownIcon
						className="size-5 shrink-0 transition-transform duration-150 ease-(--ease-out) group-data-open/review:rotate-180"
						weight="bold"
					/>
				) : isCorrect ? (
					<CheckIcon className="size-6 shrink-0" weight="bold" />
				) : (
					<XCircleIcon className="size-6 shrink-0" weight="bold" />
				)}
			</div>
			{showVerdict && (
				<div className="text-neutral-1000 mx-2.25 flex h-11.25 items-center justify-between self-stretch rounded-b-sm border border-t-0 border-neutral-200 bg-white px-4.25 text-xs group-data-open/review:rounded-none">
					Penjelasan
					<CaretDownIcon
						className="size-5 transition-transform duration-150 ease-(--ease-out) group-data-open/review:rotate-180"
						weight="bold"
					/>
				</div>
			)}
		</>
	);
}

function UserAnswer({ question, isCorrect, label }: { question: ReviewQuestion; isCorrect: boolean; label: string }) {
	const selectedChoiceIds = new Set(
		question.userAnswer.selectedChoiceIds ??
			(question.userAnswer.selectedChoiceId === null ? [] : [question.userAnswer.selectedChoiceId]),
	);

	return (
		<div className="flex flex-col gap-3">
			<Typography weight="medium" tone="muted">
				{label}
			</Typography>
			{question.type === "essay" ? (
				<EssayAnswer answer={question.userAnswer.essayAnswer} isCorrect={isCorrect} />
			) : (
				question.choices.map((choice) => {
					const isSelected = selectedChoiceIds.has(choice.id);
					return (
						<div
							key={choice.id}
							className={cn(
								"flex items-center gap-3 rounded-lg border p-3",
								isSelected && (choice.isCorrect ? "border-green-200 bg-green-100/35" : "border-red-200 bg-red-100/10"),
							)}
						>
							<ChoiceMarker
								code={choice.code}
								isComplex={question.type === "multiple_choice_complex"}
								isSelected={isSelected}
								isCorrect={choice.isCorrect}
							/>
							<TiptapRenderer content={choice.content} className="text-sm" />
						</div>
					);
				})
			)}
		</div>
	);
}

function AnswerKey({ question }: { question: ReviewQuestion }) {
	const hasDiscussion = hasTiptapContent(question.discussion);
	const correctChoices = question.choices.filter((choice) => choice.isCorrect);

	return (
		<div className="flex flex-col gap-3">
			<Typography weight="medium" tone="muted">
				Kunci jawaban{hasDiscussion && " & pembahasan"}
			</Typography>
			<div className="bg-primary-navy-50 flex flex-col gap-3 rounded-lg border p-3 sm:p-4">
				{question.type === "essay" ? (
					<Typography weight="medium" tone="success">
						{question.essayCorrectAnswer || "-"}
					</Typography>
				) : (
					correctChoices.map((choice) => (
						<div key={choice.id} className="flex items-center gap-2 text-green-800">
							<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green-100/35 text-xs">
								{choice.code}
							</span>
							<TiptapRenderer content={choice.content} className="text-sm" />
						</div>
					))
				)}
				{hasDiscussion && (
					<div className="flex flex-col gap-2">
						<Typography weight="medium">Pembahasan:</Typography>
						<TiptapRenderer content={question.discussion} />
					</div>
				)}
			</div>
		</div>
	);
}

function EssayAnswer({ answer, isCorrect }: { answer: string | null; isCorrect: boolean }) {
	return (
		<div
			className={cn(
				"rounded-lg border p-3 text-sm",
				!answer
					? "text-muted-foreground"
					: isCorrect
						? "border-green-200 bg-green-100/35"
						: "border-red-200 bg-red-100/10",
			)}
		>
			{answer || "Tidak dijawab"}
		</div>
	);
}

function ChoiceMarker({
	code,
	isComplex,
	isSelected,
	isCorrect,
}: {
	code: string;
	isComplex: boolean;
	isSelected: boolean;
	isCorrect: boolean;
}) {
	const tone = isSelected
		? isCorrect
			? "border-green-800 bg-green-800 text-white"
			: "border-red-800 bg-red-800 text-white"
		: "border-border bg-muted";

	if (isComplex) {
		return (
			<span className={cn("flex size-6 shrink-0 items-center justify-center rounded-sm", tone)}>
				{isSelected ? (
					<CheckSquareIcon weight="fill" className="size-4" />
				) : (
					<SquareIcon weight="bold" className="size-4" />
				)}
			</span>
		);
	}

	return (
		<span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border text-xs", tone)}>
			{code}
		</span>
	);
}
