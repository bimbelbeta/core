import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon, ClipboardTextIcon, CopyIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot, AdminSection } from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { useAppForm } from "@/hooks/use-app-form";
import { orpc } from "@/lib/orpc";
import { parseQuestionSnapshot, serializeQuestionSnapshot } from "../-utils/question-clipboard";
import { ChoiceEditItem } from "./choice-edit-item";
import { ComplexChoiceEditRow } from "./complex-choice-edit-row";
import { QuestionTypeSwitcher } from "./question-type-switcher";
import type { Choice } from "./types";

const CHOICE_CODES = ["A", "B", "C", "D", "E", "F", "G"] as const;

function ChoicesEditor({
	complex,
	choices,
	onChange,
}: {
	complex: boolean;
	choices: Choice[];
	onChange: (choices: Choice[]) => void;
}) {
	const addChoice = () => {
		const nextCode = CHOICE_CODES[choices.length];
		if (nextCode) {
			onChange([...choices, { id: -Date.now(), code: nextCode, content: "", isCorrect: false }]);
		}
	};

	const updateChoice = (id: number, content: string, isCorrect: boolean) => {
		onChange(
			choices.map((c) => {
				if (c.id === id) return { ...c, content, isCorrect };
				if (!complex && isCorrect && c.isCorrect) return { ...c, isCorrect: false };
				return c;
			}),
		);
	};

	const deleteChoice = (id: number) => {
		const filtered = choices.filter((c) => c.id !== id);
		onChange(filtered.map((c, i) => ({ ...c, code: CHOICE_CODES[i] || c.code })));
	};

	return (
		<div className="flex flex-col gap-3">
			{complex ? (
				<AdminTableRoot>
					<AdminTable>
						<AdminTableHeader className="hidden sm:table-row">
							<AdminTableHead>Pernyataan</AdminTableHead>
							<AdminTableHead className="w-36">Kunci</AdminTableHead>
							<AdminTableHead className="w-12" />
						</AdminTableHeader>
						<AdminTableBody columns={3}>
							{choices.map((choice) => (
								<ComplexChoiceEditRow
									key={choice.id}
									choice={choice}
									onUpdate={(content, isCorrect) => updateChoice(choice.id, content, isCorrect)}
									onDelete={() => deleteChoice(choice.id)}
								/>
							))}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>
			) : (
				<div className="flex flex-col gap-2">
					{choices.map((choice) => (
						<ChoiceEditItem
							key={choice.id}
							choice={choice}
							onUpdate={(content, isCorrect) => updateChoice(choice.id, content, isCorrect)}
							onDelete={() => deleteChoice(choice.id)}
						/>
					))}
				</div>
			)}
			{choices.length < 7 && (
				<Button type="button" variant="outline" size="xs" onClick={addChoice} className="self-start">
					{complex ? "Tambah pernyataan" : "Tambah pilihan"}
				</Button>
			)}
		</div>
	);
}

interface EditableQuestion {
	id: number;
	type: QuestionType;
	content: Record<string, unknown>;
	discussion: Record<string, unknown>;
	essayCorrectAnswer?: string;
	tags?: string[];
}

interface QuestionFormProps {
	question?: EditableQuestion;
	initialType?: QuestionType;
	initialChoices?: Choice[];
	subtestId?: number;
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
			{!isEssay && <FieldHeading>Pilihan Jawaban</FieldHeading>}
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

function keepSingleCorrect(choices: Choice[]) {
	const firstCorrectId = choices.find((choice) => choice.isCorrect)?.id;
	return choices.map((choice) => ({ ...choice, isCorrect: choice.id === firstCorrectId }));
}

export function QuestionForm({
	question,
	initialType = "multiple_choice",
	initialChoices = [],
	subtestId,
	onSuccess,
	onCancel,
}: QuestionFormProps) {
	const isEdit = Boolean(question);
	const queryClient = useQueryClient();
	const [questionType, setQuestionType] = useState<QuestionType>(question?.type ?? initialType);
	const [choices, setChoices] = useState<Choice[]>(initialChoices);

	const changeQuestionType = (nextType: QuestionType) => {
		setQuestionType(nextType);
		if (nextType === "multiple_choice") setChoices(keepSingleCorrect);
	};

	const addQuestionToSubtestMutation = useMutation(
		orpc.admin.tryout.questionsBulk.addQuestionToSubtest.mutationOptions({
			onSuccess: () => {
				toast.success("Soal berhasil ditambahkan ke subtest");
				if (subtestId) {
					queryClient.invalidateQueries({
						queryKey: orpc.admin.tryout.questionsBulk.list.queryKey({ input: { subtestId } }),
					});
				}
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const createMutation = useMutation(
		orpc.admin.tryout.questions.create.mutationOptions({
			onSuccess: (result) => {
				toast.success("Soal berhasil dibuat");
				queryClient.invalidateQueries();
				if (subtestId) {
					addQuestionToSubtestMutation.mutate({ subtestId, questionId: result.id });
				}
				onSuccess();
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const updateMutation = useMutation(
		orpc.admin.tryout.questions.update.mutationOptions({
			onSuccess: () => {
				if (question) {
					queryClient.invalidateQueries({
						queryKey: orpc.admin.tryout.questions.find.queryKey({ input: { id: question.id } }),
					});
				}
				toast.success("Soal berhasil diperbarui");
				onSuccess();
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const initialContent: Record<string, unknown> | undefined = question?.content;
	const initialDiscussion: Record<string, unknown> | undefined = question?.discussion;
	const initialTags: string[] = question?.tags ?? [];

	const form = useAppForm({
		defaultValues: {
			content: initialContent,
			discussion: initialDiscussion,
			essayCorrectAnswer: question?.essayCorrectAnswer ?? "",
			tags: initialTags,
		},
		onSubmit: async ({ value }) => {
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
						? payload.choices.map((c) => ({
								id: c.id > 0 ? c.id : undefined,
								content: c.content,
								isCorrect: c.isCorrect,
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

	const copyQuestion = async () => {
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
			toast.success("Soal berhasil disalin");
		} catch {
			toast.error("Gagal menyalin soal ke clipboard");
		}
	};

	const pasteQuestion = async () => {
		const snapshot = await navigator.clipboard
			.readText()
			.then(parseQuestionSnapshot)
			.catch(() => undefined);
		if (!snapshot) {
			toast.error("Tidak ada soal untuk ditempel. Salin soal terlebih dahulu.");
			return;
		}
		const pastedAt = Date.now();
		setQuestionType(snapshot.type);
		setChoices(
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
		toast.success("Soal berhasil ditempel");
	};

	const essayField = (
		<form.Field
			name="essayCorrectAnswer"
			validators={{
				onChange: ({ value }: { value: string }) =>
					!isEdit && value.length > 15 ? "Kunci jawaban maksimal 15 karakter" : undefined,
			}}
		>
			{(field) => (
				<div className="flex flex-col gap-1.5">
					<Label htmlFor={field.name}>Kunci Jawaban</Label>
					<Input
						id={field.name}
						value={field.state.value}
						onChange={(e) => field.handleChange(e.target.value)}
						placeholder="Masukkan kunci jawaban..."
						maxLength={isEdit ? undefined : 15}
						required={isEdit}
					/>
					<FieldError errors={field.state.meta.errors} />
				</div>
			)}
		</form.Field>
	);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<>
						<Button type="button" variant="outline" size="default" onClick={onCancel}>
							Batal
						</Button>
						<form.AppForm>
							<form.SubmitButton form="question-form" variant="brand" size="default">
								{question ? "Simpan Perubahan" : "Simpan Soal"}
							</form.SubmitButton>
						</form.AppForm>
					</>
				}
			>
				<div className="flex items-center gap-2">
					<Button type="button" variant="ghost" size="icon-xs" aria-label="Kembali" onClick={onCancel}>
						<ArrowLeftIcon />
					</Button>
					<Typography variant="title">{question ? `Edit Soal #${question.id}` : "Buat Soal"}</Typography>
				</div>
				{!question && (
					<Typography variant="body" tone="muted">
						{subtestId ? "Soal baru masuk ke bank soal dan subtest ini." : "Soal baru masuk ke bank soal."}
					</Typography>
				)}
			</AdminPageHeader>

			<AdminPageContent>
				<form.AppForm>
					<form.Form id="question-form" className="flex flex-col gap-4">
						<div className="xl:grid-cols-detail grid gap-4">
							<div className="flex min-w-0 flex-col gap-4">
								<Card variant="panel">
									<AdminSection
										title={question ? "Edit Konten Soal" : "Buat Konten Soal"}
										actions={<QuestionTypeSwitcher value={questionType} onChange={changeQuestionType} />}
									>
										<FieldHeading>Konten Soal *</FieldHeading>
										<form.Field name="content">
											{(field) => (
												<TiptapSimpleEditor
													label="Konten soal"
													content={field.state.value}
													onChange={(content) => field.handleChange(content)}
													toolbarActions={
														<>
															<Button type="button" variant="ghost" size="xs" onClick={() => void copyQuestion()}>
																<CopyIcon />
																Salin Soal
															</Button>
															<Button type="button" variant="ghost" size="xs" onClick={() => void pasteQuestion()}>
																<ClipboardTextIcon />
																Tempel Soal
															</Button>
														</>
													}
												/>
											)}
										</form.Field>
									</AdminSection>

									<AnswerEditorSection
										questionType={questionType}
										choices={choices}
										essayField={essayField}
										onChoicesChange={setChoices}
									/>
								</Card>

								<Card variant="panel">
									<AdminSection title="Pembahasan" description="Tampil untuk peserta setelah soal selesai.">
										<form.Field name="discussion">
											{(field) => (
												<TiptapSimpleEditor
													label="Pembahasan"
													content={field.state.value}
													onChange={(content) => field.handleChange(content)}
												/>
											)}
										</form.Field>
									</AdminSection>
								</Card>
							</div>

							<aside className="flex min-w-0 flex-col gap-4">
								{question && questionType !== "essay" && (
									<Card variant="panel">
										<AdminSection title="Detail">
											<dl className="flex items-baseline justify-between gap-3">
												<dt className="text-muted-foreground text-meta">Pilihan</dt>
												<dd className="text-meta text-right font-medium tabular-nums">{choices.length}</dd>
											</dl>
										</AdminSection>
									</Card>
								)}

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
							</aside>
						</div>
					</form.Form>
				</form.AppForm>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
