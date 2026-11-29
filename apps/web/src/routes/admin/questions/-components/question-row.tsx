import { DotsThreeIcon, TrashIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminTableCell, AdminTableRow } from "@/components/admin/admin-table";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TableRowStack, tableRowLinkClass } from "@/components/ui/table-row-stack";
import { extractTextFromTiptap } from "@/lib/content-text";
import { formatDateMedium } from "@/lib/format-date";
import { type BodyOutputs, orpc } from "@/lib/orpc";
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
				queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.questions.list.key() });
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<AdminTableRow>
			<AdminTableCell className="pl-3">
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
							{question.tags?.map((t) => (
								<Badge key={t} variant="outline" className="text-meta font-normal">
									{t}
								</Badge>
							))}
						</>
					}
				/>
			</AdminTableCell>
			<AdminTableCell className="text-muted-foreground text-meta hidden text-right whitespace-nowrap sm:table-cell">
				{question.createdAt ? formatDateMedium(new Date(question.createdAt)) : "—"}
			</AdminTableCell>
			<AdminTableCell className="relative z-10 text-right align-top">
				<div className="flex items-center justify-end gap-2">
					<AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="ghost" size="icon-xs" aria-label={`Aksi untuk soal ${question.id}`}>
									<DotsThreeIcon className="size-4" weight="bold" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuItem asChild>
									<Link to="/admin/questions/$questionId" params={{ questionId: question.id.toString() }}>
										Buka soal
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
									<TrashIcon className="size-4" /> Hapus soal
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<AlertDialogContent onClick={(e) => e.stopPropagation()}>
							<AlertDialogHeader>
								<AlertDialogTitle className="text-base">Hapus Soal</AlertDialogTitle>
								<AlertDialogDescription>
									Apakah Anda yakin ingin menghapus soal #{question.id}? Tindakan ini tidak dapat dibatalkan.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
								<AlertDialogAction
									size="xs"
									variant="destructive"
									onClick={() => deleteMutation.mutate({ id: question.id })}
								>
									Hapus
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			</AdminTableCell>
		</AdminTableRow>
	);
}
