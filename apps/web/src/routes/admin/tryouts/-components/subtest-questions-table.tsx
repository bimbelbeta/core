import { TrashIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { Button } from "@/components/ui/button";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { extractTextFromTiptap } from "@/lib/content-text";
import type { BodyOutputs } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface SubtestQuestionsTableProps {
	questions: BodyOutputs["admin"]["tryout"]["questionsBulk"]["list"]["questions"];
	tryoutId: number;
	subtestId: number;
	isPending?: boolean;
	isRemoving?: boolean;
	onRemove: (questionId: number) => void;
}

export function SubtestQuestionsTable({
	questions,
	tryoutId,
	subtestId,
	isPending,
	isRemoving,
	onRemove,
}: SubtestQuestionsTableProps) {
	const [removeQuestionId, setRemoveQuestionId] = useState<number | null>(null);

	return (
		<AdminTableRoot>
			<AdminTable className="table-fixed">
				<AdminTableHeader>
					<AdminTableHead>Soal</AdminTableHead>
					<AdminTableHead className="w-16 text-right">
						<span className="sr-only">Aksi</span>
					</AdminTableHead>
				</AdminTableHeader>
				<AdminTableBody
					isLoading={isPending}
					isEmpty={!isPending && questions.length === 0}
					emptyMessage="Subtest ini belum punya soal."
					columns={2}
				>
					{questions.map((item, index) => {
						const preview = extractTextFromTiptap(item.question.content);

						return (
							<AdminTableRow key={item.id}>
								<AdminTableCell>
									<TableRowStack
										title={
											<Link
												to="/admin/questions/$questionId"
												params={{ questionId: item.question.id.toString() }}
												search={{ tryoutId, subtestId }}
												className={cn(tableRowLinkClass, "line-clamp-2")}
											>
												{preview || "(Konten kosong)"}
											</Link>
										}
										subtitle={
											<>
												<span className="font-mono tabular-nums">Soal {index + 1}</span>
												<span aria-hidden>·</span>
												<span>{QUESTION_TYPE_SHORT_LABELS[item.question.type] ?? item.question.type}</span>
											</>
										}
									/>
								</AdminTableCell>
								<AdminTableCell className="relative z-10 text-right">
									<Button
										variant="ghost"
										size="icon-xs"
										disabled={isRemoving}
										aria-label={`Hapus soal nomor ${index + 1} dari subtest`}
										onClick={() => setRemoveQuestionId(item.question.id)}
									>
										<TrashIcon className="text-destructive size-4" />
									</Button>
									<AdminDeleteConfirm
										open={removeQuestionId === item.question.id}
										onOpenChange={(open) => setRemoveQuestionId(open ? item.question.id : null)}
										title="Hapus soal dari subtest"
										description={`Soal nomor ${index + 1} akan dilepas dari subtest ini. Soal tetap tersimpan di bank soal.`}
										onConfirm={async () => {
											onRemove(item.question.id);
											setRemoveQuestionId(null);
										}}
									/>
								</AdminTableCell>
							</AdminTableRow>
						);
					})}
				</AdminTableBody>
			</AdminTable>
		</AdminTableRoot>
	);
}
