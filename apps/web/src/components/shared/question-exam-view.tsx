import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Checkbox } from "@/components/ui/checkbox";
import { Item } from "@/components/ui/item";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const ESSAY_MAX_CHARACTERS = 15;

export type AnswerChoiceFeedback = "correct" | "incorrect" | "missed";

export interface ExamChoice {
	id: number;
	code: string;
	content: string;
}

export function QuestionExamView({ isComplexQuestion, children }: { isComplexQuestion: boolean; children: ReactNode }) {
	return (
		<div className="@container flex min-h-0 flex-1 flex-col">
			<div
				className={cn(
					"grid min-h-0 flex-1 grid-cols-1 gap-4 rounded-lg border p-4",
					isComplexQuestion ? "@3xl:grid-cols-1" : "@3xl:grid-cols-2",
				)}
			>
				{children}
			</div>
		</div>
	);
}

export function QuestionPanelView({
	questionKey,
	content,
	isComplexQuestion,
	isLoading,
	emptyState,
}: {
	questionKey?: string | number;
	content?: unknown;
	isComplexQuestion: boolean;
	isLoading?: boolean;
	emptyState?: ReactNode;
}) {
	return (
		<div
			className={cn(
				"flex h-full min-h-0 min-w-0 flex-col overflow-hidden",
				isComplexQuestion ? "border-b pb-4" : "border-b pb-4 @3xl:border-r @3xl:border-b-0 @3xl:pr-4 @3xl:pb-0",
			)}
		>
			<div key={questionKey} className="min-w-0 flex-1 overflow-y-auto overscroll-contain">
				{isLoading ? (
					<div className="space-y-3 py-1">
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-11/12" />
						<Skeleton className="h-5 w-4/5" />
						<Skeleton className="h-5 w-2/3" />
					</div>
				) : (
					(emptyState ?? <TiptapRenderer content={content} />)
				)}
			</div>
		</div>
	);
}

export function AnswerPanelView({
	questionKey,
	type,
	choices,
	selectedChoiceId,
	selectedChoiceIds,
	essayAnswer,
	isSavingEssay = false,
	showSavedEssayStatus = true,
	emptyChoiceLabel,
	disabled = false,
	choiceFeedback,
	essayFeedback,
	essayMaxLength = ESSAY_MAX_CHARACTERS,
	onSelectChoice,
	onToggleComplexChoice,
	onEssayChange,
}: {
	questionKey: string | number;
	type: QuestionType;
	choices: ExamChoice[];
	selectedChoiceId: number | null;
	selectedChoiceIds: number[];
	essayAnswer: string;
	isSavingEssay?: boolean;
	showSavedEssayStatus?: boolean;
	emptyChoiceLabel?: string;
	disabled?: boolean;
	choiceFeedback?: Record<number, AnswerChoiceFeedback>;
	essayFeedback?: "correct" | "incorrect";
	essayMaxLength?: number | null;
	onSelectChoice: (choiceId: number) => void;
	onToggleComplexChoice: (choiceId: number) => void;
	onEssayChange: (value: string) => void;
}) {
	const hasFeedbackSlot = choiceFeedback !== undefined;

	return (
		<div className="flex h-full min-h-0 min-w-0 flex-col">
			<div
				key={questionKey}
				className={cn(
					"flex min-w-0 flex-col gap-2",
					type === "multiple_choice_complex" && "min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1",
				)}
			>
				{type === "multiple_choice" ? (
					<RadioGroup
						aria-label="Pilih satu jawaban"
						disabled={disabled}
						value={selectedChoiceId === null ? null : String(selectedChoiceId)}
						onValueChange={(nextValue) => {
							if (disabled || !nextValue) return;
							onSelectChoice(Number(nextValue));
						}}
					>
						{choices.map((choice) => (
							<AnswerOption
								key={choice.id}
								choiceId={choice.id}
								code={choice.code}
								content={choice.content}
								emptyChoiceLabel={emptyChoiceLabel}
								selected={selectedChoiceId === choice.id}
								disabled={disabled}
								feedback={choiceFeedback?.[choice.id]}
								reserveFeedbackSlot={hasFeedbackSlot}
							/>
						))}
					</RadioGroup>
				) : type === "multiple_choice_complex" ? (
					<ComplexAnswerOptions
						choices={choices}
						selectedIds={new Set(selectedChoiceIds)}
						emptyChoiceLabel={emptyChoiceLabel}
						disabled={disabled}
						choiceFeedback={choiceFeedback}
						onToggle={onToggleComplexChoice}
					/>
				) : (
					<EssayAnswerView
						value={essayAnswer}
						isSaving={isSavingEssay}
						showSavedStatus={showSavedEssayStatus}
						disabled={disabled}
						feedback={essayFeedback}
						maxLength={essayMaxLength}
						onChange={onEssayChange}
					/>
				)}
			</div>
		</div>
	);
}

function EssayAnswerView({
	value,
	isSaving = false,
	showSavedStatus = true,
	disabled = false,
	feedback,
	maxLength = ESSAY_MAX_CHARACTERS,
	onChange,
}: {
	value: string;
	isSaving?: boolean;
	showSavedStatus?: boolean;
	disabled?: boolean;
	feedback?: "correct" | "incorrect";
	maxLength?: number | null;
	onChange: (value: string) => void;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<Textarea
				aria-label="Jawaban"
				placeholder="Tuliskan jawabanmu di sini"
				value={value}
				disabled={disabled}
				tone={feedback ?? "default"}
				maxLength={maxLength ?? undefined}
				onChange={(event) => onChange(event.target.value.trimStart())}
				className="min-h-37.5"
			/>
			<div className="text-muted-foreground flex min-h-4 items-center justify-between gap-2 text-xs">
				<span className="shrink-0 tabular-nums">
					{typeof maxLength === "number" ? `${value.length}/${maxLength} karakter` : `${value.length} karakter`}
				</span>
				{showSavedStatus &&
					(isSaving ? (
						<span className="shrink-0">Menyimpan...</span>
					) : value ? (
						<span className="flex shrink-0 items-center gap-1">
							<CheckIcon className="size-3.5" weight="bold" />
							Tersimpan
						</span>
					) : null)}
			</div>
		</div>
	);
}

function ChoiceText({ content, emptyChoiceLabel }: { content: string; emptyChoiceLabel?: string }) {
	if (emptyChoiceLabel && content.trim() === "") {
		return <span className="text-muted-foreground min-w-0 flex-1 italic">{emptyChoiceLabel}</span>;
	}
	return <span className="min-w-0 flex-1 wrap-anywhere whitespace-normal">{content}</span>;
}

function FeedbackIcon({ feedback }: { feedback?: AnswerChoiceFeedback }) {
	if (feedback === "correct" || feedback === "missed") {
		return <CheckIcon weight="bold" className="size-4 text-green-800" aria-hidden="true" />;
	}
	if (feedback === "incorrect") {
		return <XIcon weight="bold" className="size-4 text-red-800" aria-hidden="true" />;
	}
	return null;
}

function ComplexAnswerOptions({
	choices,
	selectedIds,
	emptyChoiceLabel,
	disabled = false,
	choiceFeedback,
	onToggle,
}: {
	choices: ExamChoice[];
	selectedIds: Set<number>;
	emptyChoiceLabel?: string;
	disabled?: boolean;
	choiceFeedback?: Record<number, AnswerChoiceFeedback>;
	onToggle: (choiceId: number) => void;
}) {
	return (
		<fieldset disabled={disabled} className="flex flex-col gap-3">
			<legend className="mb-3 text-sm font-medium">Pilih semua jawaban yang benar</legend>
			{choices.map((choice) => {
				const isSelected = selectedIds.has(choice.id);
				const feedback = choiceFeedback?.[choice.id];
				const variant =
					feedback === "correct"
						? "success"
						: feedback === "incorrect"
							? "destructive"
							: feedback === "missed"
								? "missed"
								: "outline";

				return (
					<Item
						key={choice.id}
						variant={variant}
						selected={feedback ? false : isSelected}
						locked={disabled}
						size="lg"
						className={cn(
							"relative w-full min-w-0 touch-manipulation flex-nowrap items-start justify-between text-left",
							!disabled && "cursor-(--cursor-interactive)",
						)}
						render={(props) => <label {...props}>{props.children}</label>}
					>
						<ChoiceText content={choice.content} emptyChoiceLabel={emptyChoiceLabel} />
						<Checkbox
							variant="lg"
							tone={feedback ?? "default"}
							checked={isSelected}
							disabled={disabled}
							onCheckedChange={() => {
								if (!disabled) onToggle(choice.id);
							}}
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
	emptyChoiceLabel,
	selected,
	disabled = false,
	feedback,
	reserveFeedbackSlot = false,
}: {
	choiceId: number;
	code: string;
	content: string;
	emptyChoiceLabel?: string;
	selected: boolean;
	disabled?: boolean;
	feedback?: AnswerChoiceFeedback;
	reserveFeedbackSlot?: boolean;
}) {
	const variant =
		feedback === "correct"
			? "success"
			: feedback === "incorrect"
				? "destructive"
				: feedback === "missed"
					? "missed"
					: "outline";

	return (
		<Item
			variant={variant}
			selected={feedback ? false : selected}
			locked={disabled}
			size="lg"
			className={cn(
				"w-full min-w-0 touch-manipulation flex-nowrap text-start",
				!disabled && "cursor-(--cursor-interactive)",
			)}
			render={(props) => <Radio {...props} data-slot="radio" value={String(choiceId)} disabled={disabled} />}
		>
			<span
				className={cn(
					"border-foreground/20 shrink-0 rounded-xs border px-2.5 py-0.5 text-sm font-medium transition-colors duration-100 ease-(--ease-out) motion-reduce:transition-none",
					feedback === "correct" && "border-green-800 bg-green-800 text-white",
					feedback === "incorrect" && "border-red-800 bg-red-800 text-white",
					feedback === "missed" && "border-green-800/60 bg-green-100/60 text-green-800",
					!feedback && selected && "bg-primary text-primary-foreground",
				)}
			>
				{code}
			</span>
			<ChoiceText content={content} emptyChoiceLabel={emptyChoiceLabel} />
			{reserveFeedbackSlot && (
				<span className="flex size-5 shrink-0 items-center justify-center">
					<FeedbackIcon feedback={feedback} />
				</span>
			)}
		</Item>
	);
}
