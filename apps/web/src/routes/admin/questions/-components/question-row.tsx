import { EyeIcon } from "@phosphor-icons/react";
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
import { prefetchTiptapEditor } from "@/components/tiptap/prefetch-tiptap-editor";
import { TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { QuestionPreviewByIdDialog } from "./question-preview-dialog";

type QuestionListItem = BodyOutputs["admin"]["tryout"]["questions"]["list"]["items"][number];

export function QuestionRow({ question, selected = false }: { question: QuestionListItem; selected?: boolean }) {
	const queryClient = useQueryClient();
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
	const [previewOpen, setPreviewOpen] = useState(false);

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
		<AdminTableRow selected={selected}>
			<AdminTableCell className="relative z-10 w-11">
				<Checkbox value={question.id.toString()} aria-label={`Pilih soal #${question.id}`} />
			</AdminTableCell>
			<AdminTableCell>
				<TableRowStack
					title={
						<Link
							to="/admin/questions/$questionId"
							params={{ questionId: question.id.toString() }}
							onMouseEnter={prefetchTiptapEditor}
							onFocus={prefetchTiptapEditor}
							className={cn(tableRowLinkClass, "line-clamp-2")}
						>
							<TiptapTextPreview content={question.content} fallback="(Konten kosong)" />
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
					<DropdownMenuItem onSelect={() => setPreviewOpen(true)}>
						<EyeIcon className="size-4" /> Pratinjau soal
					</DropdownMenuItem>
					<AdminRowLinkItem
						render={
							<Link
								to="/admin/questions/$questionId"
								params={{ questionId: question.id.toString() }}
								onMouseEnter={prefetchTiptapEditor}
								onFocus={prefetchTiptapEditor}
							/>
						}
					>
						Buka soal
					</AdminRowLinkItem>
					<AdminRowDeleteItem onSelect={() => setIsDeleteDialogOpen(true)}>Hapus soal</AdminRowDeleteItem>
				</AdminRowActions>
				<QuestionPreviewByIdDialog questionId={question.id} open={previewOpen} onOpenChange={setPreviewOpen} />
				<AdminDeleteConfirm
					open={isDeleteDialogOpen}
					onOpenChange={setIsDeleteDialogOpen}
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
