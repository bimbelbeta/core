import {
	CaretDownIcon,
	CheckIcon,
	CheckSquareIcon,
	MinusCircleIcon,
	SquareIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { TiptapRenderer, TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { IndexMarker } from "@/components/ui/index-marker";
import { Typography } from "@/components/ui/typography";
import { hasTiptapContent } from "@/lib/content-text";
import { cn } from "@/lib/utils";
import { classifyReviewStatus } from "../-utils/review";
import type { ReviewQuestionData, ReviewStatus } from "../-utils/review";

export type { ReviewQuestionData };

const STATUS_ARIA_LABELS: Record<ReviewStatus, string> = {
	correct: "benar",
	wrong: "salah",
	unanswered: "belum dijawab",
};

export function QuestionReviewItem({
	number,
	question,
	showVerdict = true,
	answerLabel = "Jawaban kamu",
	defaultOpen = false,
	open,
	onOpenChange,
	emptyContentLabel,
	emptyChoiceLabel,
}: {
	number: number;
	question: ReviewQuestionData;
	showVerdict?: boolean;
	answerLabel?: string;
	defaultOpen?: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	emptyContentLabel?: string;
	emptyChoiceLabel?: string;
}) {
	const status = classifyReviewStatus(question);
	const isCorrect = status === "correct";
	const isDoubtful = Boolean(question.userAnswer.isDoubtful);
	const hasContent = hasTiptapContent(question.content);

	const triggerLabel = showVerdict
		? `Soal ${number}, ${STATUS_ARIA_LABELS[status]}${isDoubtful ? ", ragu-ragu" : ""}`
		: `Soal ${number}${isDoubtful ? ", ragu-ragu" : ""}`;

	return (
		<Collapsible
			defaultOpen={defaultOpen}
			open={open}
			onOpenChange={onOpenChange}
			className="group/review flex flex-col items-center"
		>
			<CollapsibleTrigger
				render={
					<button type="button" aria-label={triggerLabel} className="flex w-full flex-col items-center text-left" />
				}
			>
				<ReviewHeader
					number={number}
					question={question}
					status={status}
					isDoubtful={isDoubtful}
					showVerdict={showVerdict}
				/>
			</CollapsibleTrigger>

			<CollapsibleContent className="self-stretch">
				<div className="text-neutral-1000 @container flex flex-col gap-4 rounded-b-lg border border-t-0 bg-white p-4 text-xs">
					{emptyContentLabel && !hasContent ? (
						<p className="text-muted-foreground text-sm italic">{emptyContentLabel}</p>
					) : (
						<TiptapRenderer content={question.content} />
					)}

					<div className="grid grid-cols-1 gap-4 @[44rem]:grid-cols-2">
						<UserAnswer
							question={question}
							isCorrect={isCorrect}
							label={answerLabel}
							emptyChoiceLabel={emptyChoiceLabel}
						/>
						<AnswerKey question={question} emptyChoiceLabel={emptyChoiceLabel} />
					</div>
				</div>
			</CollapsibleContent>
		</Collapsible>
	);
}

function ReviewHeader({
	number,
	question,
	status,
	isDoubtful,
	showVerdict,
}: {
	number: number;
	question: ReviewQuestionData;
	status: ReviewStatus;
	isDoubtful: boolean;
	showVerdict: boolean;
}) {
	const isUnanswered = status === "unanswered";
	const headerBgClass =
		status === "correct"
			? "bg-green-100"
			: status === "wrong"
				? "bg-red-100/40"
				: "border border-b-0 bg-neutral-200/60";
	const markerTone = !showVerdict || isUnanswered ? "default" : status;
	const showBadges = isDoubtful || (showVerdict && isUnanswered);

	return (
		<>
			<div
				className={cn(
					"text-neutral-1000 flex min-h-20 w-full items-center gap-4 px-4 py-2",
					showVerdict
						? ["rounded-t-lg", headerBgClass]
						: "rounded-lg border bg-white group-data-open/review:rounded-b-none",
				)}
			>
				<IndexMarker tone={markerTone}>{number}</IndexMarker>
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<div className="line-clamp-2 text-sm leading-snug font-medium">
						<TiptapTextPreview content={question.content} fallback={`Soal ${number}`} />
					</div>
					{showBadges && (
						<div className="flex flex-wrap items-center gap-1.5">
							{showVerdict && isUnanswered && <Badge variant="secondary">Belum dijawab</Badge>}
							{isDoubtful && <Badge variant="highlight">Ragu-ragu</Badge>}
						</div>
					)}
				</div>
				{!showVerdict ? (
					<CaretDownIcon className="size-5 shrink-0 transition-transform duration-150 ease-(--ease-out) group-data-open/review:rotate-180" />
				) : status === "correct" ? (
					<CheckIcon className="size-6 shrink-0" />
				) : status === "wrong" ? (
					<XCircleIcon className="size-6 shrink-0" />
				) : (
					<MinusCircleIcon className="text-muted-foreground size-6 shrink-0" />
				)}
			</div>
			{showVerdict && (
				<div className="text-neutral-1000 flex h-11 items-center justify-between self-stretch rounded-b-lg border border-t-0 bg-white px-4 text-xs group-data-open/review:rounded-none">
					Penjelasan
					<CaretDownIcon className="size-5 transition-transform duration-150 ease-(--ease-out) group-data-open/review:rotate-180" />
				</div>
			)}
		</>
	);
}

function ReviewChoiceContent({ content, emptyChoiceLabel }: { content: string; emptyChoiceLabel?: string }) {
	if (emptyChoiceLabel && content.trim() === "") {
		return <span className="text-muted-foreground text-sm italic">{emptyChoiceLabel}</span>;
	}
	return <TiptapRenderer content={content} className="min-w-0 flex-1 text-sm wrap-break-word" />;
}

function UserAnswer({
	question,
	isCorrect,
	label,
	emptyChoiceLabel,
}: {
	question: ReviewQuestionData;
	isCorrect: boolean;
	label: string;
	emptyChoiceLabel?: string;
}) {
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
								"flex items-start gap-3 rounded-lg border p-3",
								isSelected && (choice.isCorrect ? "border-green-200 bg-green-100/35" : "border-red-200 bg-red-100/10"),
							)}
						>
							<ChoiceMarker
								code={choice.code}
								isComplex={question.type === "multiple_choice_complex"}
								isSelected={isSelected}
								isCorrect={choice.isCorrect}
							/>
							<ReviewChoiceContent content={choice.content} emptyChoiceLabel={emptyChoiceLabel} />
						</div>
					);
				})
			)}
		</div>
	);
}

function AnswerKey({ question, emptyChoiceLabel }: { question: ReviewQuestionData; emptyChoiceLabel?: string }) {
	const hasDiscussion = hasTiptapContent(question.discussion);
	const correctChoices = question.choices.filter((choice) => choice.isCorrect);

	return (
		<div className="flex flex-col gap-3">
			<Typography weight="medium" tone="muted">
				Kunci jawaban{hasDiscussion && " & pembahasan"}
			</Typography>
			<div className="bg-primary-navy-50 flex flex-col gap-3 rounded-lg border p-3 @[40rem]:p-4">
				{question.type === "essay" ? (
					<Typography weight="medium" tone="success">
						{question.essayCorrectAnswer || "-"}
					</Typography>
				) : correctChoices.length === 0 ? (
					<Typography tone="muted">Jawaban benar belum ditandai.</Typography>
				) : (
					correctChoices.map((choice) => (
						<div key={choice.id} className="flex items-start gap-2 text-green-800">
							<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green-100/35 text-xs">
								{choice.code}
							</span>
							<ReviewChoiceContent content={choice.content} emptyChoiceLabel={emptyChoiceLabel} />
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
				"rounded-lg border p-3 text-sm wrap-anywhere",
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
				{isSelected ? <CheckSquareIcon weight="fill" className="size-4" /> : <SquareIcon className="size-4" />}
			</span>
		);
	}

	return (
		<span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border text-xs", tone)}>
			{code}
		</span>
	);
}
