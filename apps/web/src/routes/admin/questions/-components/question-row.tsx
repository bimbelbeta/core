import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminDeleteConfirm, AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import { AdminTableCell, AdminTableRow } from "@/components/admin/admin-table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { toast } from "@/components/ui/toast";
import { extractTextFromTiptap } from "@/lib/content-text";
import { getErrorMessage } from "@/lib/error-message";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type QuestionListItem = BodyOutputs["admin"]["tryout"]["questions"]["list"]["items"][number];

export function QuestionRow({ question }: { question: QuestionListItem }) {
	const queryClient = useQueryClient();
	const [deleteOpen, setDeleteOpen] = useState(false);
	const contentPreview = extractTextFromTiptap(question.content);

	const deleteMutation = useMutation(
		orpc.admin.tryout.questions.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Soal berhasil dihapus");
				setDeleteOpen(false);
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
				void queryClient.invalidateQueries({ queryKey: orpc.admin.content.listPracticeQuestions.key() });
				void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<AdminTableRow>
			<AdminTableCell>
				<TableRowStack
					title={
						<Link
							to="/admin/questions/$questionId"
							params={{ questionId: question.id.toString() }}
							className={cn(tableRowLinkClass, "line-clamp-2")}
						>
							{contentPreview || "(Konten kosong)"}
						</Link>
					}
					subtitle={
						<>
							<span className="font-mono">#{question.id}</span>
							<span aria-hidden>·</span>
							<span>{QUESTION_TYPE_SHORT_LABELS[question.type] ?? question.type}</span>
							{question.tags?.map((tag) => (
								<Badge key={tag} variant="outline">
									{tag}
								</Badge>
							))}
						</>
					}
				/>
			</AdminTableCell>
			<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap sm:table-cell">
				{question.createdAt ? formatDateMedium(new Date(question.createdAt)) : "—"}
			</AdminTableCell>
			<AdminTableCell className="relative z-10 text-right align-top">
				<AdminRowActions label={`Aksi untuk soal ${question.id}`}>
					<DropdownMenuItem
						render={<Link to="/admin/questions/$questionId" params={{ questionId: question.id.toString() }} />}
					>
						Buka soal
					</DropdownMenuItem>
					<AdminRowDeleteItem onSelect={() => setDeleteOpen(true)}>Hapus soal</AdminRowDeleteItem>
				</AdminRowActions>
				<AdminDeleteConfirm
					open={deleteOpen}
					onOpenChange={setDeleteOpen}
					title={`Hapus soal #${question.id}?`}
					description="Soal ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
					onConfirm={async () => {
						await deleteMutation.mutateAsync({ id: question.id });
					}}
				/>
			</AdminTableCell>
		</AdminTableRow>
	);
}
