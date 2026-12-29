import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { CheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Checkbox } from "@/components/ui/checkbox";
import { Item } from "@/components/ui/item";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const ESSAY_MAX_CHARACTERS = 15;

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
	onSelectChoice: (choiceId: number) => void;
	onToggleComplexChoice: (choiceId: number) => void;
	onEssayChange: (value: string) => void;
}) {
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
						value={selectedChoiceId === null ? null : String(selectedChoiceId)}
						onValueChange={(nextValue) => {
							if (!nextValue) return;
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
							/>
						))}
					</RadioGroup>
				) : type === "multiple_choice_complex" ? (
					<ComplexAnswerOptions
						choices={choices}
						selectedIds={new Set(selectedChoiceIds)}
						emptyChoiceLabel={emptyChoiceLabel}
						onToggle={onToggleComplexChoice}
					/>
				) : (
					<EssayAnswerView
						value={essayAnswer}
						isSaving={isSavingEssay}
						showSavedStatus={showSavedEssayStatus}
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
	onChange,
}: {
	value: string;
	isSaving?: boolean;
	showSavedStatus?: boolean;
	onChange: (value: string) => void;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<Textarea
				aria-label="Jawaban"
				placeholder="Tuliskan jawabanmu di sini"
				value={value}
				maxLength={ESSAY_MAX_CHARACTERS}
				onChange={(event) => onChange(event.target.value.trimStart())}
				className="min-h-37.5"
			/>
			<div className="text-muted-foreground flex min-h-4 items-center justify-between gap-2 text-xs">
				<span className="shrink-0 tabular-nums">
					{value.length}/{ESSAY_MAX_CHARACTERS} karakter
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

function ComplexAnswerOptions({
	choices,
	selectedIds,
	emptyChoiceLabel,
	onToggle,
}: {
	choices: ExamChoice[];
	selectedIds: Set<number>;
	emptyChoiceLabel?: string;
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
						className="relative w-full min-w-0 cursor-(--cursor-interactive) touch-manipulation flex-nowrap items-start justify-between text-left"
						render={(props) => <label {...props}>{props.children}</label>}
					>
						<ChoiceText content={choice.content} emptyChoiceLabel={emptyChoiceLabel} />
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
	emptyChoiceLabel,
	selected,
}: {
	choiceId: number;
	code: string;
	content: string;
	emptyChoiceLabel?: string;
	selected: boolean;
}) {
	return (
		<Item
			variant="outline"
			selected={selected}
			size="lg"
			className="w-full min-w-0 cursor-(--cursor-interactive) touch-manipulation flex-nowrap text-start"
			render={(props) => <Radio {...props} data-slot="radio" value={String(choiceId)} />}
		>
			<span
				className={cn(
					"border-foreground/20 shrink-0 rounded-xs border px-2.5 py-0.5 text-sm font-medium transition-colors duration-100 ease-(--ease-out) motion-reduce:transition-none",
					selected && "bg-primary text-primary-foreground",
				)}
			>
				{code}
			</span>
			<ChoiceText content={content} emptyChoiceLabel={emptyChoiceLabel} />
		</Item>
	);
}
