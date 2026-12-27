import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
	AdminDeleteConfirm,
	AdminRowActions,
	AdminRowDeleteItem,
	AdminRowLinkItem,
} from "@/components/admin/admin-row-actions";
import { AdminTableActionsCell, AdminTableCell, AdminTableRow } from "@/components/admin/admin-table";
import { Badge } from "@/components/ui/badge";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { extractTextFromTiptap } from "@/lib/content-text";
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
			onSuccess: () =>
				Promise.all([
					queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() }),
					queryClient.invalidateQueries({ queryKey: orpc.admin.content.listPracticeQuestions.key() }),
					queryClient.invalidateQueries({ queryKey: orpc.subject.key() }),
				]),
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
							<span className="font-mono tabular-nums">#{question.id}</span>
							<span aria-hidden>·</span>
							<span>{QUESTION_TYPE_SHORT_LABELS[question.type] ?? question.type}</span>
							{question.tags?.slice(0, 3).map((tag) => (
								<Badge key={tag} variant="outline">
									{tag}
								</Badge>
							))}
							{question.tags && question.tags.length > 3 && (
								<span className="tabular-nums">+{question.tags.length - 3}</span>
							)}
						</>
					}
				/>
			</AdminTableCell>
			<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap sm:table-cell">
				{question.createdAt ? formatDateMedium(new Date(question.createdAt)) : "—"}
			</AdminTableCell>
			<AdminTableActionsCell>
				<AdminRowActions label={`Aksi untuk soal ${question.id}`}>
					<AdminRowLinkItem
						render={<Link to="/admin/questions/$questionId" params={{ questionId: question.id.toString() }} />}
					>
						Buka soal
					</AdminRowLinkItem>
					<AdminRowDeleteItem onSelect={() => setDeleteOpen(true)}>Hapus soal</AdminRowDeleteItem>
				</AdminRowActions>
				<AdminDeleteConfirm
					open={deleteOpen}
					onOpenChange={setDeleteOpen}
					title={`Hapus soal #${question.id}?`}
					description="Soal ini akan dihapus permanen. Kamu tidak dapat membatalkan tindakan ini."
					confirmLabel="Hapus soal"
					onConfirm={async () => {
						await deleteMutation.mutateAsync({ id: question.id });
					}}
				/>
			</AdminTableActionsCell>
		</AdminTableRow>
	);
}
