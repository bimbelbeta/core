import { ArrowLeftIcon, ChatTextIcon, CheckIcon, PencilSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot, AdminSection } from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { DetailPageSkeleton } from "@/components/admin/detail-page-skeleton";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Typography } from "@/components/ui/typography";
import { hasTiptapContent } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { QuestionForm } from "./-components/question-form";

const searchSchema = type({
	"tryoutId?": "number",
	"subtestId?": "number",
});

export const Route = createFileRoute("/admin/questions/$questionId")({
	staticData: { breadcrumb: "Detail soal", breadcrumbParent: { label: "Bank soal", to: "/admin/questions" } },
	validateSearch: searchSchema,
	component: QuestionDetailPage,
});

function QuestionDetailPage() {
	const { questionId: rawQuestionId } = Route.useParams();
	const questionId = parseRouteParamToNumber(rawQuestionId);
	const { tryoutId, subtestId } = Route.useSearch();
	const [isEditing, setIsEditing] = useState(false);

	const { data, isPending } = useQuery(
		orpc.admin.tryout.questions.find.queryOptions({
			input: { id: questionId },
		}),
	);

	if (isPending) {
		return <DetailPageSkeleton />;
	}

	if (!data) {
		throw notFound();
	}

	const { question, choices } = data;

	if (isEditing) {
		return (
			<QuestionForm
				question={{
					id: question.id,
					type: question.type,
					content: question.content as Record<string, unknown>,
					discussion: question.discussion as Record<string, unknown>,
					essayCorrectAnswer: question.essayCorrectAnswer ?? undefined,
					tags: question.tags ?? undefined,
				}}
				initialChoices={choices ?? []}
				onSuccess={() => setIsEditing(false)}
				onCancel={() => setIsEditing(false)}
			/>
		);
	}

	const hasChoices = (question.type === "multiple_choice" || question.type === "multiple_choice_complex") && choices;

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader
				actions={
					<Button variant="brand" size="sm" onClick={() => setIsEditing(true)}>
						<PencilSimpleIcon className="size-4" />
						Edit Soal
					</Button>
				}
			>
				<div className="flex items-center gap-2">
					{tryoutId && subtestId ? (
						<Button
							variant="ghost"
							size="icon-xs"
							aria-label="Kembali ke subtest"
							render={
								<Link
									to="/admin/tryouts/$tryoutId"
									params={{ tryoutId: tryoutId.toString() }}
									search={{ tab: "subtests", subtest: subtestId }}
								/>
							}
						>
							<ArrowLeftIcon />
						</Button>
					) : (
						<Button
							variant="ghost"
							size="icon-xs"
							aria-label="Kembali ke bank soal"
							render={<Link to="/admin/questions" />}
						>
							<ArrowLeftIcon />
						</Button>
					)}
					<Typography variant="title" weight="bold">
						Soal #{question.id}
					</Typography>
				</div>
			</AdminPageHeader>

			<AdminPageContent className="gap-5">
				<Card variant="panel">
					<AdminSection title="Konten Soal">
						<TiptapRenderer content={question.content} className="max-w-none rounded-xl border bg-white p-4" />
					</AdminSection>

					<QuestionAnswerSection
						type={question.type}
						choices={choices}
						essayCorrectAnswer={question.essayCorrectAnswer}
					/>
				</Card>

				<Card variant="panel">
					<AdminSection title="Pembahasan" description="Tampil untuk peserta setelah soal selesai.">
						{hasTiptapContent(question.discussion) ? (
							<TiptapRenderer content={question.discussion} className="max-w-none rounded-xl border bg-white p-4" />
						) : (
							<div className="rounded-xl border">
								<Empty className="min-h-40">
									<EmptyHeader>
										<EmptyMedia variant="icon">
											<ChatTextIcon />
										</EmptyMedia>
										<EmptyTitle>Belum ada pembahasan</EmptyTitle>
										<EmptyDescription>Pembahasan tampil untuk peserta setelah soal selesai.</EmptyDescription>
									</EmptyHeader>
									<Button variant="outline" size="xs" onClick={() => setIsEditing(true)}>
										<PencilSimpleIcon className="size-3.5" />
										Tulis pembahasan
									</Button>
								</Empty>
							</div>
						)}
					</AdminSection>
				</Card>

				<Card variant="panel">
					<QuestionDetailSidebar
						type={question.type}
						choiceCount={hasChoices ? choices.length : undefined}
						tags={question.tags}
					/>
				</Card>
			</AdminPageContent>
		</AdminPageRoot>
	);
}

interface QuestionChoiceItem {
	id: number;
	code: string;
	content: string;
	isCorrect: boolean;
}

function QuestionAnswerSection({
	type: questionType,
	choices,
	essayCorrectAnswer,
}: {
	type: string;
	choices?: QuestionChoiceItem[] | null;
	essayCorrectAnswer?: string | null;
}) {
	if (questionType === "multiple_choice" && choices) {
		return (
			<AdminSection title="Pilihan jawaban" description="Pilihan bertanda benar adalah kunci jawaban.">
				<div className="flex flex-col gap-2">
					{choices.map((choice) => (
						<div
							key={choice.id}
							className={cn(
								"flex items-center gap-3 rounded-xl border px-4 py-3",
								choice.isCorrect ? "border-green-200 bg-green-100/40" : "border-border bg-white",
							)}
						>
							<span
								className={cn(
									"flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
									choice.isCorrect ? "bg-green-800 text-white" : "bg-neutral-200/70 text-neutral-700",
								)}
							>
								{choice.code}
							</span>
							<span className="text-row-title flex-1">{choice.content}</span>
							{choice.isCorrect && <Badge variant="success">Benar</Badge>}
						</div>
					))}
				</div>
			</AdminSection>
		);
	}

	if (questionType === "multiple_choice_complex" && choices) {
		return (
			<AdminSection title="Pilihan jawaban" description="Setiap pernyataan dinilai benar atau salah.">
				<AdminTableRoot>
					<AdminTable>
						<AdminTableHeader className="hidden sm:table-row">
							<AdminTableHead>Pernyataan</AdminTableHead>
							<AdminTableHead className="w-24">Kunci</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody columns={2}>
							{choices.map((choice) => (
								<AdminTableRow key={choice.id}>
									<AdminTableCell>
										<span className="text-row-title">{choice.content}</span>
									</AdminTableCell>
									<AdminTableCell>
										{choice.isCorrect ? (
											<Badge variant="success">
												<CheckIcon className="size-3" weight="bold" />
												Benar
											</Badge>
										) : (
											<Badge variant="outline">
												<XIcon className="size-3" weight="bold" />
												Salah
											</Badge>
										)}
									</AdminTableCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>
			</AdminSection>
		);
	}

	if (questionType === "essay") {
		return (
			<AdminSection title="Jawaban benar" description="Acuan penilaian jawaban esai.">
				{essayCorrectAnswer ? (
					<p className="text-row-title rounded-md border p-3">{essayCorrectAnswer}</p>
				) : (
					<Typography variant="body" tone="muted">
						Belum diisi.
					</Typography>
				)}
			</AdminSection>
		);
	}

	return null;
}

function QuestionDetailSidebar({
	type: questionType,
	choiceCount,
	tags,
}: {
	type: keyof typeof QUESTION_TYPE_SHORT_LABELS | (string & {});
	choiceCount?: number;
	tags?: string[] | null;
}) {
	const typeLabel =
		questionType in QUESTION_TYPE_SHORT_LABELS
			? QUESTION_TYPE_SHORT_LABELS[questionType as keyof typeof QUESTION_TYPE_SHORT_LABELS]
			: questionType;

	return (
		<aside className="grid min-w-0 gap-5 sm:grid-cols-2">
			<AdminSection title="Detail">
				<dl className="flex flex-col gap-2.5">
					<div className="flex items-baseline justify-between gap-3">
						<dt className="text-muted-foreground text-meta">Jenis</dt>
						<dd className="text-meta text-right font-medium">{typeLabel}</dd>
					</div>
					{choiceCount !== undefined && (
						<div className="flex items-baseline justify-between gap-3">
							<dt className="text-muted-foreground text-meta">Pilihan</dt>
							<dd className="text-meta text-right font-medium tabular-nums">{choiceCount}</dd>
						</div>
					)}
				</dl>
			</AdminSection>

			<AdminSection title="Tags">
				{tags && tags.length > 0 ? (
					<div className="flex flex-wrap gap-1.5">
						{tags.map((tag) => (
							<Badge key={tag} variant="outline">
								{tag}
							</Badge>
						))}
					</div>
				) : (
					<Typography variant="body" tone="muted">
						Belum ada tag.
					</Typography>
				)}
			</AdminSection>
		</aside>
	);
}
