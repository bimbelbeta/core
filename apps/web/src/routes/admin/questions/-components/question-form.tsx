import { type QuestionType, QuestionTypeSchema } from "@bimbelbeta/contract/common/enums";
import { FloppyDiskIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import { toast } from "sonner";
import {
	AdminBackButton,
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
	AdminSection,
} from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagInput } from "@/components/ui/tag-input";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { ChoiceEditItem } from "./choice-edit-item";
import { ComplexChoiceEditRow } from "./complex-choice-edit-row";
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

	const form = useForm({
		defaultValues: {
			content: initialContent,
			discussion: initialDiscussion,
			essayCorrectAnswer: question?.essayCorrectAnswer ?? "",
			tags: initialTags,
		},
		onSubmit: async ({ value }) => {
			const hasChoices = questionType === "multiple_choice" || questionType === "multiple_choice_complex";
			if (question) {
				updateMutation.mutate({
					id: question.id,
					content: value.content ?? "",
					discussion: value.discussion ?? "",
					essayCorrectAnswer: questionType === "essay" ? value.essayCorrectAnswer : undefined,
					tags: value.tags.length > 0 ? value.tags : undefined,
					choices: hasChoices
						? choices.map((c) => ({ id: c.id > 0 ? c.id : undefined, content: c.content, isCorrect: c.isCorrect }))
						: undefined,
				});
				return;
			}
			createMutation.mutate({
				type: questionType,
				content: value.content ?? "",
				discussion: value.discussion ?? "",
				essayCorrectAnswer: questionType === "essay" ? value.essayCorrectAnswer : undefined,
				tags: value.tags.length > 0 ? value.tags : undefined,
				choices: hasChoices ? choices : undefined,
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
					<Label htmlFor={field.name}>Kunci jawaban</Label>
					<Input
						id={field.name}
						value={field.state.value}
						onChange={(e) => field.handleChange(e.target.value)}
						placeholder="Masukkan kunci jawaban..."
						maxLength={isEdit ? undefined : 15}
						required={isEdit}
					/>
					{field.state.meta.errors.map((error) => {
						const message =
							typeof error === "string"
								? error
								: error && typeof error === "object" && "message" in error
									? String(error.message)
									: String(error);
						return (
							<Typography key={message} variant="caption" tone="destructive">
								{message}
							</Typography>
						);
					})}
				</div>
			)}
		</form.Field>
	);

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<AdminBackButton onClick={onCancel}>Kembali</AdminBackButton>
					<Typography variant="title">{question ? `Edit soal #${question.id}` : "Buat soal"}</Typography>
					{!question && (
						<Typography variant="body" tone="muted">
							{subtestId ? "Soal baru masuk ke bank soal dan subtest ini." : "Soal baru masuk ke bank soal."}
						</Typography>
					)}
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<Button type="button" variant="outline" size="xs" onClick={onCancel}>
						Batal
					</Button>
					<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
						{([canSubmit, isSubmitting]) => (
							<Button
								type="submit"
								form="question-form"
								size="xs"
								isPending={isSubmitting}
								disabled={!canSubmit || isSubmitting}
							>
								<FloppyDiskIcon className="size-3.5" />
								{question ? "Simpan perubahan" : "Simpan soal"}
							</Button>
						)}
					</form.Subscribe>
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<form
					id="question-form"
					onSubmit={(e) => {
						e.preventDefault();
						form.handleSubmit();
					}}
					className="flex flex-col gap-4"
				>
					<div className="xl:grid-cols-detail grid gap-4">
						<div className="flex min-w-0 flex-col gap-4">
							<AdminSection title="Konten soal" description="Pertanyaan yang dibaca peserta.">
								<form.Field name="content">
									{(field) => (
										<TiptapSimpleEditor
											label="Konten soal"
											content={field.state.value}
											onChange={(content) => field.handleChange(content)}
										/>
									)}
								</form.Field>
							</AdminSection>

							<AdminSection
								title="Jawaban"
								description={
									question
										? questionType === "essay"
											? "Kunci jawaban acuan penilaian esai."
											: "Pilihan bertanda benar adalah kunci jawaban."
										: "Tipe soal menentukan bentuk kunci jawaban."
								}
							>
								{question ? (
									questionType === "essay" ? (
										essayField
									) : (
										<ChoicesEditor
											complex={questionType === "multiple_choice_complex"}
											choices={choices}
											onChange={setChoices}
										/>
									)
								) : (
									<Tabs
										value={questionType}
										onValueChange={(val) => {
											if (QuestionTypeSchema.allows(val)) setQuestionType(val);
										}}
									>
										<TabsList>
											<TabsTrigger value="multiple_choice">{QUESTION_TYPE_SHORT_LABELS.multiple_choice}</TabsTrigger>
											<TabsTrigger value="multiple_choice_complex">
												{QUESTION_TYPE_SHORT_LABELS.multiple_choice_complex}
											</TabsTrigger>
											<TabsTrigger value="essay">{QUESTION_TYPE_SHORT_LABELS.essay}</TabsTrigger>
										</TabsList>
										<TabsContent value="multiple_choice" className="mt-4">
											<ChoicesEditor complex={false} choices={choices} onChange={setChoices} />
										</TabsContent>
										<TabsContent value="multiple_choice_complex" className="mt-4">
											<ChoicesEditor complex choices={choices} onChange={setChoices} />
										</TabsContent>
										<TabsContent value="essay" className="mt-4">
											{essayField}
										</TabsContent>
									</Tabs>
								)}
							</AdminSection>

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
						</div>

						<aside className="flex min-w-0 flex-col gap-4">
							{question && (
								<AdminSection title="Detail">
									<dl className="flex flex-col gap-2.5">
										<div className="flex items-baseline justify-between gap-3">
											<dt className="text-muted-foreground text-meta">Jenis</dt>
											<dd className="text-meta text-right font-medium">
												{QUESTION_TYPE_SHORT_LABELS[question.type] ?? question.type}
											</dd>
										</div>
										{question.type !== "essay" && (
											<div className="flex items-baseline justify-between gap-3">
												<dt className="text-muted-foreground text-meta">Pilihan</dt>
												<dd className="text-meta text-right font-medium tabular-nums">{choices.length}</dd>
											</div>
										)}
									</dl>
								</AdminSection>
							)}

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
						</aside>
					</div>
				</form>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
