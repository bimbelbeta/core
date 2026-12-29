import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { DesktopIcon, DeviceMobileIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { RefObject } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { AnswerPanelView, QuestionExamView, QuestionPanelView } from "@/components/shared/question-exam-view";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { hasTiptapContent, isRecord } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { QuestionReviewItem } from "@/routes/_authenticated/tryout/-components/question-review-item";
import type { Choice } from "./types";

type PreviewMode = "exam" | "review";
type PreviewViewport = "phone" | "desktop";

interface QuestionPreviewDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	triggerRef?: RefObject<HTMLButtonElement | null>;
	question: {
		type: QuestionType;
		choices: Choice[];
		content: Record<string, unknown> | undefined;
		discussion: Record<string, unknown> | undefined;
		essayCorrectAnswer: string;
	};
}

export function QuestionPreviewDialog({ open, onOpenChange, triggerRef, question }: QuestionPreviewDialogProps) {
	// Render on document.body so admin-shell typography overrides do not affect the student preview.
	const container = typeof document === "undefined" ? undefined : document.body;

	return (
		<Dialog open={open} onOpenChange={onOpenChange} container={container}>
			<DialogContent size="full" className="sm:max-w-5xl" finalFocus={() => triggerRef?.current ?? null}>
				<DialogHeader>
					<DialogTitle>Pratinjau siswa</DialogTitle>
				</DialogHeader>
				<QuestionPreviewBody {...question} />
			</DialogContent>
		</Dialog>
	);
}

interface QuestionPreviewByIdDialogProps {
	questionId: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function QuestionPreviewByIdDialog({ questionId, open, onOpenChange }: QuestionPreviewByIdDialogProps) {
	const container = typeof document === "undefined" ? undefined : document.body;
	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.questions.find.queryOptions({
			input: { id: questionId },
			enabled: open,
		}),
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange} container={container}>
			<DialogContent size="full" className="sm:max-w-5xl">
				<DialogHeader>
					<DialogTitle>Pratinjau soal #{questionId}</DialogTitle>
				</DialogHeader>
				{isPending ? (
					<DialogBody>
						<div className="mx-auto flex w-full max-w-83 flex-col gap-4 py-4" aria-busy>
							<Skeleton className="h-5 w-32" />
							<Skeleton className="h-28 w-full" />
							<Skeleton className="h-12 w-full" />
							<Skeleton className="h-12 w-full" />
							<Skeleton className="h-12 w-full" />
						</div>
					</DialogBody>
				) : isLoadingError ? (
					<DialogBody>
						<ErrorState title="Pratinjau soal gagal dimuat" error={error} onRetry={refetch} />
					</DialogBody>
				) : data ? (
					<QuestionPreviewBody
						type={data.question.type}
						choices={data.choices}
						content={isRecord(data.question.content) ? data.question.content : undefined}
						discussion={isRecord(data.question.discussion) ? data.question.discussion : undefined}
						essayCorrectAnswer={data.question.essayCorrectAnswer ?? ""}
					/>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

function QuestionPreviewBody({
	type: questionType,
	choices,
	content,
	discussion,
	essayCorrectAnswer,
}: QuestionPreviewDialogProps["question"]) {
	const [mode, setMode] = useState<PreviewMode>("exam");
	const [viewport, setViewport] = useState<PreviewViewport>("phone");
	const [selectedChoiceId, setSelectedChoiceId] = useState<number | null>(null);
	const [selectedChoiceIds, setSelectedChoiceIds] = useState<number[]>([]);
	const [essayAnswer, setEssayAnswer] = useState("");

	const isComplexQuestion = questionType === "multiple_choice_complex";
	const hasContent = hasTiptapContent(content);

	const handleToggleComplexChoice = (choiceId: number) => {
		setSelectedChoiceIds((previous) =>
			previous.includes(choiceId) ? previous.filter((id) => id !== choiceId) : [...previous, choiceId],
		);
	};

	const reviewQuestion = {
		type: questionType,
		content: content ?? {},
		discussion: discussion ?? null,
		essayCorrectAnswer: questionType === "essay" ? essayCorrectAnswer : null,
		choices: questionType === "essay" ? [] : choices,
		userAnswer: {
			selectedChoiceId: questionType === "multiple_choice" ? selectedChoiceId : null,
			selectedChoiceIds: questionType === "multiple_choice_complex" ? selectedChoiceIds : null,
			essayAnswer: questionType === "essay" ? essayAnswer || null : null,
		},
	};

	return (
		<>
			<div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-3 pb-5">
				<ToggleGroup
					aria-label="Mode pratinjau"
					value={mode}
					onValueChange={(next) => {
						if (next === "exam" || next === "review") setMode(next);
					}}
				>
					<ToggleGroupItem value="exam">Saat ujian</ToggleGroupItem>
					<ToggleGroupItem value="review">Pembahasan</ToggleGroupItem>
				</ToggleGroup>

				{/* Smaller screens have no room for the two columns, so "Desktop" would mislead. */}
				<ToggleGroup
					aria-label="Lebar layar"
					className="max-lg:hidden"
					value={viewport}
					onValueChange={(next) => {
						if (next === "phone" || next === "desktop") setViewport(next);
					}}
				>
					<ToggleGroupItem value="phone">
						<DeviceMobileIcon />
						Ponsel
					</ToggleGroupItem>
					<ToggleGroupItem value="desktop">
						<DesktopIcon />
						Desktop
					</ToggleGroupItem>
				</ToggleGroup>
			</div>

			{/* The key starts each view at the top instead of where the other one was scrolled to. */}
			<DialogBody key={mode} variant="plain">
				<div
					className={cn(
						"mx-auto w-full overflow-x-clip",
						// The widths students get on a 390px phone and on a laptop, so lines break in the same places.
						mode === "exam"
							? viewport === "phone"
								? "max-w-83"
								: "max-w-197.5"
							: viewport === "phone"
								? "max-w-91.5"
								: "max-w-208",
					)}
				>
					{mode === "exam" ? (
						<div className="bg-card text-card-foreground rounded-lg">
							<QuestionExamView isComplexQuestion={isComplexQuestion}>
								<QuestionPanelView
									questionKey={questionType}
									content={content}
									isComplexQuestion={isComplexQuestion}
									emptyState={
										hasContent ? undefined : (
											<p className="text-muted-foreground text-sm italic">Konten soal belum diisi.</p>
										)
									}
								/>
								<AnswerPanelView
									questionKey={questionType}
									type={questionType}
									choices={choices}
									selectedChoiceId={selectedChoiceId}
									selectedChoiceIds={selectedChoiceIds}
									essayAnswer={essayAnswer}
									showSavedEssayStatus={false}
									emptyChoiceLabel="Pilihan kosong"
									onSelectChoice={setSelectedChoiceId}
									onToggleComplexChoice={handleToggleComplexChoice}
									onEssayChange={setEssayAnswer}
								/>
							</QuestionExamView>
						</div>
					) : (
						<QuestionReviewItem
							number={1}
							defaultOpen
							question={reviewQuestion}
							emptyContentLabel="Konten soal belum diisi."
							emptyChoiceLabel="Pilihan kosong"
						/>
					)}
				</div>
			</DialogBody>
		</>
	);
}
