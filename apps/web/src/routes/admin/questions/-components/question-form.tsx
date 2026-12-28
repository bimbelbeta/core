import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { ClipboardTextIcon, CopyIcon } from "@phosphor-icons/react";
import { type } from "arktype";
import { useState } from "react";
import {
	AdminBackButton,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminSection,
} from "@/components/admin/admin-page";
import { UnsavedChangesDialog, UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";
import { ToolbarButton } from "@/components/ui/toolbar";
import { Typography } from "@/components/ui/typography";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { hasTiptapContent, isRecord } from "@/lib/content-text";
import type { BodyOutputs } from "@/lib/orpc";
import { useSaveQuestion } from "../-hooks/use-save-question";
import { parseQuestionSnapshot, serializeQuestionSnapshot } from "../-utils/question-clipboard";
import { ChoicesEditor } from "./choices-editor";
import { QuestionTypeSwitcher } from "./question-type-switcher";
import { CHOICE_CODES } from "./types";
import type { Choice } from "./types";
import { UnattachedQuestionDialog } from "./unattached-question-dialog";

/** The save button sits at the top, so on a phone the message can be below the screen. */
function scrollToError(element: HTMLElement | null) {
	element?.scrollIntoView({ block: "center" });
}

const BLANK_CHOICES: Choice[] = CHOICE_CODES.slice(0, 5).map((code, i) => ({
	id: -(i + 1),
	code,
	content: "",
	isCorrect: false,
}));

function getChoicesError(questionType: QuestionType, choices: Choice[]) {
	if (questionType === "essay") return undefined;
	if (choices.some((choice) => choice.content.trim() === "")) {
		return "Masih ada pilihan jawaban yang kosong. Isi atau hapus dulu.";
	}
	if (!choices.some((choice) => choice.isCorrect)) return "Tandai jawaban yang benar dulu.";
	return undefined;
}

interface QuestionFormProps {
	question?: BodyOutputs["admin"]["tryout"]["questions"]["find"]["question"];
	initialType?: QuestionType;
	initialChoices?: Choice[];
	subtestId?: number;
	/** Renders only the body and footer, for a dialog that has its own header. */
	inDialog?: boolean;
	onSuccess: () => void;
	onCancel: () => void;
}

function buildQuestionPayload(
	questionType: QuestionType,
	choices: Choice[],
	value: {
		content: Record<string, unknown> | undefined;
		discussion: Record<string, unknown> | undefined;
		essayCorrectAnswer: string;
		tags: string[];
	},
) {
	const hasChoices = questionType === "multiple_choice" || questionType === "multiple_choice_complex";
	return {
		content: value.content ?? "",
		discussion: value.discussion ?? "",
		essayCorrectAnswer: questionType === "essay" ? value.essayCorrectAnswer : undefined,
		tags: value.tags.length > 0 ? value.tags : undefined,
		hasChoices,
		choices,
	};
}

function FieldHeading({ children }: { children: React.ReactNode }) {
	return (
		<Typography variant="body" weight="medium" as="h3">
			{children}
		</Typography>
	);
}

function AnswerEditorSection({
	questionType,
	choices,
	essayField,
	onChoicesChange,
}: {
	questionType: QuestionType;
	choices: Choice[];
	essayField: React.ReactNode;
	onChoicesChange: (choices: Choice[]) => void;
}) {
	const isEssay = questionType === "essay";

	return (
		<div className="flex flex-col gap-3">
			{!isEssay && <FieldHeading>Pilihan jawaban</FieldHeading>}
			{isEssay ? (
				essayField
			) : (
				<ChoicesEditor
					complex={questionType === "multiple_choice_complex"}
					choices={choices}
					onChange={onChoicesChange}
				/>
			)}
		</div>
	);
}

function QuestionFormLayout({
	questionId,
	inDialog,
	onBack,
	actions,
	children,
}: {
	questionId?: number;
	inDialog?: boolean;
	onBack: () => void;
	actions: React.ReactNode;
	children: React.ReactNode;
}) {
	if (inDialog) {
		return (
			<>
				<DialogBody variant="plain">{children}</DialogBody>
				<DialogFooter className="flex-row flex-wrap *:flex-1 max-sm:*:data-[slot=action-error]:order-first max-sm:*:data-[slot=action-error]:basis-full sm:*:flex-none">
					{actions}
				</DialogFooter>
			</>
		);
	}

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader actions={actions}>
				<AdminBackButton onClick={onBack}>{questionId ? "Kembali ke soal" : "Kembali ke bank soal"}</AdminBackButton>
				<Typography variant="title" weight="bold">
					{questionId ? `Edit soal #${questionId}` : "Buat soal"}
				</Typography>
				{!questionId && (
					<Typography variant="body" tone="muted">
						Soal baru masuk ke bank soal.
					</Typography>
				)}
			</AdminPageHeader>

			<AdminPageContent>{children}</AdminPageContent>
		</AdminPageRoot>
	);
}

function keepSingleCorrect(choices: Choice[]) {
	const firstCorrectId = choices.find((choice) => choice.isCorrect)?.id;
	return choices.map((choice) => ({ ...choice, isCorrect: choice.id === firstCorrectId }));
}

export function QuestionForm({
	question,
	initialType = "multiple_choice",
	initialChoices = BLANK_CHOICES,
	subtestId,
	inDialog,
	onSuccess,
	onCancel,
}: QuestionFormProps) {
	const [questionType, setQuestionType] = useState<QuestionType>(question?.type ?? initialType);
	const [choices, setChoices] = useState<Choice[]>(initialChoices);

	const [isDiscardOpen, setIsDiscardOpen] = useState(false);
	const [invalidChoiceAttempts, setInvalidChoiceAttempts] = useState(0);
	const [isContentUploading, setIsContentUploading] = useState(false);
	const [isDiscussionUploading, setIsDiscussionUploading] = useState(false);
	const isUploadingImages = isContentUploading || isDiscussionUploading;
	const choicesError = getChoicesError(questionType, choices);

	const changeChoices = (nextChoices: Choice[]) => {
		setChoices(nextChoices);
		setInvalidChoiceAttempts(0);
	};

	const changeQuestionType = (nextType: QuestionType) => {
		setQuestionType(nextType);
		setInvalidChoiceAttempts(0);
		if (nextType === "multiple_choice") setChoices(keepSingleCorrect);
	};

	const { createMutation, updateMutation, addQuestionToSubtestMutation, unattachedQuestionId } = useSaveQuestion({
		subtestId,
		onSuccess,
	});
	const [isCopied, showCopied] = useDone();
	const [isPasted, showPasted] = useDone();
	const [clipboardError, setClipboardError] = useState<string>();

	const initialContent: Record<string, unknown> | undefined = isRecord(question?.content)
		? question.content
		: undefined;
	const initialDiscussion: Record<string, unknown> | undefined = isRecord(question?.discussion)
		? question.discussion
		: undefined;
	const initialTags: string[] = question?.tags ?? [];

	const form = useAppForm({
		defaultValues: {
			content: initialContent,
			discussion: initialDiscussion,
			essayCorrectAnswer: question?.essayCorrectAnswer ?? "",
			tags: initialTags,
		},
		onSubmit: async ({ value }) => {
			if (choicesError) {
				setInvalidChoiceAttempts((attempts) => attempts + 1);
				return;
			}
			const payload = buildQuestionPayload(questionType, choices, value);
			if (question) {
				await updateMutation.mutateAsync({
					id: question.id,
					type: questionType,
					content: payload.content,
					discussion: payload.discussion,
					essayCorrectAnswer: payload.essayCorrectAnswer,
					tags: payload.tags,
					choices: payload.hasChoices
						? payload.choices.map((choice) => ({
								id: choice.id > 0 ? choice.id : undefined,
								content: choice.content,
								isCorrect: choice.isCorrect,
							}))
						: undefined,
				});
				return;
			}
			await createMutation.mutateAsync({
				type: questionType,
				content: payload.content,
				discussion: payload.discussion,
				essayCorrectAnswer: payload.essayCorrectAnswer,
				tags: payload.tags,
				choices: payload.hasChoices ? payload.choices : undefined,
			});
		},
		validators: {
			onChange: type({
				content: "unknown",
				discussion: "unknown",
				essayCorrectAnswer: "string",
				tags: "string[]",
			}),
		},
	});

	const [initialAnswers] = useState({ questionType, choices });
	const hasChanges = () =>
		isUploadingImages ||
		!form.state.isDefaultValue ||
		questionType !== initialAnswers.questionType ||
		choices !== initialAnswers.choices;

	const handleCancel = () => {
		if (hasChanges()) setIsDiscardOpen(true);
		else onCancel();
	};

	const copyQuestion = async () => {
		setClipboardError(undefined);
		const { content, discussion, essayCorrectAnswer, tags } = form.state.values;
		try {
			await navigator.clipboard.writeText(
				serializeQuestionSnapshot({
					type: questionType,
					content,
					discussion,
					essayCorrectAnswer,
					tags,
					choices: choices.map((choice) => ({ content: choice.content, isCorrect: choice.isCorrect })),
				}),
			);
			void showCopied("Soal disalin");
		} catch {
			setClipboardError("Soal belum disalin. Izinkan akses clipboard di browser lalu coba lagi.");
		}
	};

	const pasteQuestion = async () => {
		setClipboardError(undefined);
		const snapshot = await navigator.clipboard
			.readText()
			.then(parseQuestionSnapshot)
			.catch(() => undefined);
		if (!snapshot) {
			setClipboardError("Tidak ada soal untuk ditempel. Salin soal dulu.");
			return;
		}
		const pastedAt = Date.now();
		setQuestionType(snapshot.type);
		changeChoices(
			snapshot.choices.slice(0, CHOICE_CODES.length).map((choice, index) => ({
				...choice,
				id: -(pastedAt + index),
				code: CHOICE_CODES[index] ?? "",
			})),
		);
		form.setFieldValue("content", snapshot.content);
		form.setFieldValue("discussion", snapshot.discussion);
		form.setFieldValue("essayCorrectAnswer", snapshot.essayCorrectAnswer);
		form.setFieldValue("tags", snapshot.tags);
		void showPasted("Soal ditempel");
	};

	const essayField = (
		<form.Field
			name="essayCorrectAnswer"
			validators={{
				onChange: ({ value }: { value: string }) =>
					value.length > 15 ? "Kunci jawaban maksimal 15 karakter" : undefined,
				onSubmit: ({ value }: { value: string }) => (value.trim() === "" ? "Kunci jawaban wajib diisi" : undefined),
			}}
		>
			{(field) => (
				<div className="flex flex-col gap-1.5">
					<Label htmlFor={field.name}>Kunci jawaban</Label>
					<Input
						id={field.name}
						value={field.state.value}
						onChange={(event) => field.handleChange(event.target.value)}
						placeholder="Masukkan kunci jawaban..."
						maxLength={15}
						aria-invalid={field.state.meta.errors.length > 0}
						aria-describedby={`${field.name}-error`}
					/>
					<FieldError ref={scrollToError} id={`${field.name}-error`} errors={field.state.meta.errors} />
				</div>
			)}
		</form.Field>
	);

	return (
		<QuestionFormLayout
			questionId={question?.id}
			inDialog={inDialog}
			onBack={handleCancel}
			actions={
				<>
					<ActionError error={question ? updateMutation.error : createMutation.error} />
					{isUploadingImages && <span className="text-muted-foreground text-xs">Menunggu unggahan gambar...</span>}
					<Button type="button" variant="outline" size="xs" onClick={handleCancel}>
						Batal
					</Button>
					<form.AppForm>
						<form.SubmitButton form="question-form" disabled={isUploadingImages}>
							{question ? "Simpan perubahan" : "Simpan soal"}
						</form.SubmitButton>
					</form.AppForm>
				</>
			}
		>
			<UnsavedChangesGuard hasChanges={hasChanges} />
			<UnsavedChangesDialog open={isDiscardOpen} onKeepEditing={() => setIsDiscardOpen(false)} onDiscard={onCancel} />
			{subtestId !== undefined && unattachedQuestionId !== undefined && (
				<UnattachedQuestionDialog
					questionId={unattachedQuestionId}
					error={addQuestionToSubtestMutation.error}
					isRetrying={addQuestionToSubtestMutation.isPending}
					onRetry={() =>
						addQuestionToSubtestMutation.mutate({ subtestId, questionId: unattachedQuestionId }, { onSuccess })
					}
					onClose={onSuccess}
				/>
			)}
			<form.AppForm>
				<form.Form id="question-form" className="flex flex-col gap-5">
					<Card variant="panel">
						<AdminSection
							title="Konten soal *"
							actions={<QuestionTypeSwitcher value={questionType} onChange={changeQuestionType} />}
						>
							<form.Field
								name="content"
								validators={{
									onSubmit: ({ value }) => (hasTiptapContent(value) ? undefined : "Konten soal wajib diisi"),
								}}
							>
								{(field) => (
									<>
										<TiptapSimpleEditor
											label="Konten soal"
											content={field.state.value}
											onUploadingChange={setIsContentUploading}
											onChange={(content) => {
												setClipboardError(undefined);
												field.handleChange(content);
											}}
											toolbarActions={
												<>
													<ToolbarButton
														size="xs"
														onClick={() => void copyQuestion()}
														render={<Button variant="ghost" size="xs" icon={<CopyIcon />} isDone={isCopied} />}
													>
														Salin soal
													</ToolbarButton>
													<ToolbarButton
														size="xs"
														onClick={() => void pasteQuestion()}
														render={<Button variant="ghost" size="xs" icon={<ClipboardTextIcon />} isDone={isPasted} />}
													>
														Tempel soal
													</ToolbarButton>
													<ActionError error={clipboardError} />
												</>
											}
										/>
										<FieldError ref={scrollToError} errors={field.state.meta.errors} />
									</>
								)}
							</form.Field>
						</AdminSection>

						<AnswerEditorSection
							questionType={questionType}
							choices={choices}
							essayField={essayField}
							onChoicesChange={changeChoices}
						/>
						{invalidChoiceAttempts > 0 && choicesError && (
							<FieldError key={invalidChoiceAttempts} ref={scrollToError} errors={[choicesError]} />
						)}
					</Card>

					<Card variant="panel">
						<AdminSection title="Pembahasan" description="Tampil untuk peserta setelah soal selesai.">
							<form.Field name="discussion">
								{(field) => (
									<TiptapSimpleEditor
										label="Pembahasan"
										showUploadInfo={false}
										content={field.state.value}
										onUploadingChange={setIsDiscussionUploading}
										onChange={(content) => field.handleChange(content)}
									/>
								)}
							</form.Field>
						</AdminSection>
					</Card>
					<Card variant="panel">
						<AdminSection title="Tags" description="Memudahkan penyaringan di bank soal.">
							<form.Field name="tags">
								{(field) => (
									<TagInput
										value={field.state.value}
										onChange={(tags) => field.handleChange(tags)}
										placeholder="Tambah tag..."
										maxLength={10}
									/>
								)}
							</form.Field>
						</AdminSection>
					</Card>
				</form.Form>
			</form.AppForm>
		</QuestionFormLayout>
	);
}
