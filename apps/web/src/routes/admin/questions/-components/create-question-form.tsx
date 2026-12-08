import { type QuestionType, QuestionTypeSchema } from "@bimbelbeta/contract/common/enums";
import { FloppyDiskIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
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
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagInput } from "@/components/ui/tag-input";
import { Typography } from "@/components/ui/typography";
import { orpc, queryClient } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { MultipleChoiceComplexQuestionForm } from "./multiple-choice-complex-question-form";
import { MultipleChoiceQuestionForm } from "./multiple-choice-question-form";
import type { Choice } from "./types";

interface CreateQuestionFormProps {
	questionType: QuestionType;
	subtestId?: number;
	onSuccess: () => void;
	onCancel: () => void;
}

export function CreateQuestionForm({
	questionType: initialType,
	subtestId,
	onSuccess,
	onCancel,
}: CreateQuestionFormProps) {
	const [questionType, setQuestionType] = useState<QuestionType>(initialType);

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
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	const defaultChoices: Choice[] = [];

	const form = useForm({
		defaultValues: {
			content: null as Record<string, unknown> | null,
			discussion: null as Record<string, unknown> | null,
			essayCorrectAnswer: "",
			tags: [] as string[],
			choices: defaultChoices,
		},
		onSubmit: async ({ value }) => {
			createMutation.mutate({
				type: questionType,
				content: value.content ?? "",
				discussion: value.discussion ?? "",
				essayCorrectAnswer: questionType === "essay" ? value.essayCorrectAnswer : undefined,
				tags: value.tags.length > 0 ? value.tags : undefined,
				choices:
					questionType === "multiple_choice" || questionType === "multiple_choice_complex" ? value.choices : undefined,
			});
		},
		validators: {
			onChange: type({
				content: "unknown",
				discussion: "unknown",
				essayCorrectAnswer: "string",
				tags: "string[]",
				choices: "unknown",
			}),
		},
	});

	const createMutation = useMutation(
		orpc.admin.tryout.questions.create.mutationOptions({
			onSuccess: async (result) => {
				toast.success("Soal berhasil dibuat");
				queryClient.invalidateQueries();

				if (subtestId) {
					addQuestionToSubtestMutation.mutate({ subtestId, questionId: result.id });
				}

				onSuccess();
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<AdminBackButton onClick={onCancel}>Kembali</AdminBackButton>
					<Typography variant="title">Buat soal</Typography>
					<Typography variant="body" tone="muted">
						{subtestId ? "Soal baru masuk ke bank soal dan subtest ini." : "Soal baru masuk ke bank soal."}
					</Typography>
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<Button type="button" variant="outline" size="xs" onClick={onCancel}>
						Batal
					</Button>
					<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
						{([canSubmit, isSubmitting]) => (
							<Button
								type="submit"
								form="create-question-form"
								size="xs"
								isPending={isSubmitting}
								disabled={!canSubmit || isSubmitting}
							>
								<FloppyDiskIcon className="size-3.5" />
								Simpan soal
							</Button>
						)}
					</form.Subscribe>
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<form
					id="create-question-form"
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
											content={field.state.value ?? undefined}
											onChange={(content) => field.handleChange(content)}
										/>
									)}
								</form.Field>
							</AdminSection>

							<AdminSection title="Jawaban" description="Tipe soal menentukan bentuk kunci jawaban.">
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
										<form.Field name="choices">
											{(field) => (
												<MultipleChoiceQuestionForm
													choices={field.state.value}
													onChoicesChange={(newChoices) => field.handleChange(newChoices)}
												/>
											)}
										</form.Field>
									</TabsContent>

									<TabsContent value="multiple_choice_complex" className="mt-4">
										<form.Field name="choices">
											{(field) => (
												<MultipleChoiceComplexQuestionForm
													choices={field.state.value}
													onChoicesChange={(newChoices) => field.handleChange(newChoices)}
												/>
											)}
										</form.Field>
									</TabsContent>

									<TabsContent value="essay" className="mt-4">
										<form.Field
											name="essayCorrectAnswer"
											validators={{
												onChange: ({ value }: { value: string }) => {
													if (value.length > 15) {
														return "Kunci jawaban maksimal 15 karakter";
													}
													return undefined;
												},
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
														maxLength={15}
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
									</TabsContent>
								</Tabs>
							</AdminSection>

							<AdminSection title="Pembahasan" description="Tampil untuk peserta setelah soal selesai.">
								<form.Field name="discussion">
									{(field) => (
										<TiptapSimpleEditor
											label="Pembahasan"
											content={field.state.value ?? undefined}
											onChange={(content) => field.handleChange(content)}
										/>
									)}
								</form.Field>
							</AdminSection>
						</div>

						<aside className="flex min-w-0 flex-col gap-4">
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
