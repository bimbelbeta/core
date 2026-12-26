import { FileTextIcon, TrashIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { extractTextFromTiptap } from "@/lib/content-text";
import type { BodyOutputs } from "@/lib/orpc";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";

type SubtestQuestion = BodyOutputs["admin"]["tryout"]["questionsBulk"]["list"]["questions"][number];

function getPreview(item: SubtestQuestion) {
	return extractTextFromTiptap(item.question.content) || "(Konten kosong)";
}

function QuestionNumber({ index }: { index: number }) {
	return (
		<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">{index + 1}</span>
	);
}

export function SubtestQuestionsList({
	questions,
	tryoutId,
	subtestId,
	isPending,
	isRandom,
	onOpen,
	onRemove,
	onBulkRemove,
	onReorder,
}: {
	questions: SubtestQuestion[];
	tryoutId: number;
	subtestId: number;
	isPending: boolean;
	isRandom: boolean;
	onOpen: (questionId: number) => void;
	onRemove: (questionId: number) => Promise<void>;
	onBulkRemove: (questionIds: number[]) => Promise<void>;
	onReorder: (questionIds: number[]) => void;
}) {
	const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
	const questionIdSet = new Set(questions.map((item) => item.id));
	const activeSelectedIds = [...selectedIds].filter((id) => questionIdSet.has(id));
	const selectedCount = activeSelectedIds.length;
	const allSelected = questions.length > 0 && selectedCount === questions.length;

	const toggleSelect = (questionId: number, checked: boolean) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (checked) next.add(questionId);
			else next.delete(questionId);
			return next;
		});
	};

	const toggleSelectAll = (checked: boolean) => {
		setSelectedIds(checked ? new Set(questions.map((item) => item.id)) : new Set());
	};

	if (isPending) {
		return (
			<div className="flex flex-col gap-2" aria-hidden>
				{Array.from({ length: 5 }).map((_, i) => (
					// eslint-disable-next-line react/no-array-index-key -- skeleton items
					<Item key={i.toString()} variant="outline" size="sm">
						<QuestionNumber index={i} />
						<ItemContent className="min-w-0">
							<Skeleton className="h-4 w-full max-w-md" />
							<Skeleton className="h-3 w-24" />
						</ItemContent>
					</Item>
				))}
			</div>
		);
	}

	if (questions.length === 0) {
		return (
			<Card variant="flush">
				<Empty className="min-h-48">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<FileTextIcon />
						</EmptyMedia>
						<EmptyTitle>Subtest ini belum punya soal</EmptyTitle>
					</EmptyHeader>
				</Empty>
			</Card>
		);
	}

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-wrap items-center justify-between gap-2 px-1">
				<label className="text-muted-foreground flex cursor-pointer items-center gap-2 text-xs select-none">
					<Checkbox
						checked={allSelected}
						onCheckedChange={(checked) => toggleSelectAll(checked === true)}
						aria-label="Pilih semua soal"
					/>
					<span className="tabular-nums">{selectedCount > 0 ? `${selectedCount} soal dipilih` : "Pilih semua"}</span>
				</label>
				{selectedCount > 0 && (
					<div className="flex items-center gap-1.5">
						<Button size="xs" variant="ghost" onClick={() => setSelectedIds(new Set())}>
							Batal pilih
						</Button>
						<AdminDeleteConfirm
							trigger={
								<Button size="xs" variant="destructive">
									<TrashIcon className="size-3.5" /> Lepas {selectedCount} soal
								</Button>
							}
							title={`Lepas ${selectedCount} soal dari subtest?`}
							description={`${selectedCount} soal yang dipilih akan dilepas dari subtest ini. Soal tetap tersimpan di bank soal.`}
							confirmLabel="Lepas soal"
							onConfirm={async () => {
								await onBulkRemove(activeSelectedIds);
								setSelectedIds(new Set());
							}}
						/>
					</div>
				)}
			</div>

			<SortableList
				items={questions}
				getKey={(item) => item.id.toString()}
				getLabel={getPreview}
				onReorder={(items) => onReorder(items.map((item) => item.id))}
			>
				{(item, index) => (
					<Item variant="outline" size="sm">
						<Checkbox
							checked={selectedIds.has(item.id)}
							onCheckedChange={(checked) => toggleSelect(item.id, checked === true)}
							aria-label={`Pilih soal nomor ${index + 1}`}
						/>
						{!isRandom && <SortableHandle variant="boxed" />}
						<QuestionNumber index={index} />
						<ItemContent className="min-w-0">
							<TableRowStack
								title={
									<Link
										to="/admin/questions/$questionId"
										params={{ questionId: item.id.toString() }}
										search={{ tryoutId, subtestId }}
										onClick={(event) => {
											if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
											event.preventDefault();
											onOpen(item.id);
										}}
										className="line-clamp-2 hover:underline"
									>
										{getPreview(item)}
									</Link>
								}
								subtitle={QUESTION_TYPE_SHORT_LABELS[item.question.type]}
							/>
						</ItemContent>
						<ItemActions>
							<AdminDeleteConfirm
								trigger={
									<Button
										variant="ghost-destructive"
										size="icon-xs"
										aria-label={`Hapus soal nomor ${index + 1} dari subtest`}
									>
										<TrashIcon className="size-4" />
									</Button>
								}
								title="Lepas soal dari subtest?"
								description={`Soal nomor ${index + 1} akan dilepas dari subtest ini. Soal tetap tersimpan di bank soal.`}
								confirmLabel="Lepas soal"
								onConfirm={() => onRemove(item.id)}
							/>
						</ItemActions>
					</Item>
				)}
			</SortableList>
		</div>
	);
}
