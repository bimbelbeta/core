import { ChatTextIcon, CheckIcon, PencilSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { AdminSection } from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { hasTiptapContent } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { Choice } from "./types";

export function QuestionDetail({ questionId, onEdit }: { questionId: number; onEdit?: () => void }) {
	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.questions.find.queryOptions({ input: { id: questionId } }),
	);

	if (isPending) {
		return (
			<div className="flex flex-col gap-5" aria-busy>
				<Card variant="panel">
					<AdminSection title="Konten soal" actions={<Skeleton className="h-5.5 w-24" />}>
						<div className="flex flex-col gap-2 rounded-lg border p-4">
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-2/3" />
						</div>
					</AdminSection>
					<AdminSection title="Pilihan jawaban">
						<div className="flex flex-col gap-2">
							{["A", "B", "C", "D"].map((code) => (
								<div key={code} className="border-border flex items-center gap-3 rounded-md border p-3">
									<span className="border-foreground/20 text-meta rounded-xs border px-2 py-0.5 font-medium">
										{code}
									</span>
									<Skeleton className="h-3.5 w-48 max-w-full" />
								</div>
							))}
						</div>
					</AdminSection>
				</Card>
				<Card variant="panel">
					<AdminSection title="Pembahasan">
						<div className="flex flex-col gap-2 rounded-lg border p-4">
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-1/2" />
						</div>
					</AdminSection>
				</Card>
			</div>
		);
	}

	if (isLoadingError) return <ErrorState title="Soal gagal dimuat" error={error} onRetry={refetch} />;

	if (!data) return null;

	const { question, choices } = data;

	return (
		<div className="flex flex-col gap-5">
			<Card variant="panel">
				<AdminSection
					title="Konten soal"
					actions={<Badge variant="outline">{QUESTION_TYPE_SHORT_LABELS[question.type]}</Badge>}
				>
					<TiptapRenderer content={question.content} className="max-w-none rounded-lg border p-4" />
				</AdminSection>
				<QuestionAnswerSection
					type={question.type}
					choices={choices}
					essayCorrectAnswer={question.essayCorrectAnswer}
				/>
			</Card>

			<Card variant="panel">
				<AdminSection title="Pembahasan">
					{hasTiptapContent(question.discussion) ? (
						<TiptapRenderer content={question.discussion} className="bg-muted/30 max-w-none rounded-lg border p-4" />
					) : (
						<div className="rounded-md border">
							<Empty className="min-h-40">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<ChatTextIcon />
									</EmptyMedia>
									<EmptyTitle>Belum ada pembahasan</EmptyTitle>
									<EmptyDescription>Pembahasan tampil untuk peserta setelah soal selesai.</EmptyDescription>
								</EmptyHeader>
								{onEdit && (
									<Button variant="outline" size="xs" onClick={onEdit}>
										<PencilSimpleIcon />
										Tulis pembahasan
									</Button>
								)}
							</Empty>
						</div>
					)}
				</AdminSection>
			</Card>

			{question.tags && question.tags.length > 0 && (
				<Card variant="panel">
					<AdminSection title="Tags">
						<div className="flex flex-wrap gap-1.5">
							{question.tags.map((tag) => (
								<Badge key={tag} variant="outline">
									{tag}
								</Badge>
							))}
						</div>
					</AdminSection>
				</Card>
			)}
		</div>
	);
}

function QuestionAnswerSection({
	type: questionType,
	choices,
	essayCorrectAnswer,
}: {
	type: string;
	choices?: Choice[] | null;
	essayCorrectAnswer?: string | null;
}) {
	if (questionType === "multiple_choice" && choices) {
		return (
			<AdminSection title="Pilihan jawaban">
				<div className="flex flex-col gap-2">
					{choices.map((choice) => (
						<div
							key={choice.id}
							className={cn(
								"flex items-start gap-3 rounded-md border p-3",
								choice.isCorrect ? "border-green-200 bg-green-100/40" : "border-border",
							)}
						>
							<span
								className={cn(
									"border-foreground/20 text-meta shrink-0 rounded-xs border px-2 py-0.5 font-medium",
									choice.isCorrect && "border-green-800 bg-green-800 text-white",
								)}
							>
								{choice.code}
							</span>
							<span className="text-row-title min-w-0 flex-1 wrap-anywhere">{choice.content}</span>
							{choice.isCorrect && (
								<Badge variant="success" className="shrink-0">
									Benar
								</Badge>
							)}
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
									<AdminTableCell className="whitespace-normal">
										<span className="text-row-title wrap-anywhere">{choice.content}</span>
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
				<p
					className={cn(
						"text-row-title rounded-md border p-3 wrap-anywhere",
						!essayCorrectAnswer && "text-muted-foreground",
					)}
				>
					{essayCorrectAnswer || "Belum diisi."}
				</p>
			</AdminSection>
		);
	}

	return null;
}
