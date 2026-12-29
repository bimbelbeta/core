import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { FileTextIcon, LinkBreakIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";
import { confirm } from "@/components/ui/confirm";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { extractTextFromTiptap } from "@/lib/content-text";
import { QUESTION_TYPE_SHORT_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface QuestionListItem {
	id: number;
	type: QuestionType;
	content: unknown;
}

/** Stretches the 16px checkbox's press area to the row's height and left edge. */
const rowCheckboxClassName = "relative before:absolute before:-inset-y-5 before:-right-1 before:-left-4";

function getPreview(item: QuestionListItem) {
	return extractTextFromTiptap(item.content) || "(Konten kosong)";
}

function QuestionNumber({ index }: { index: number }) {
	return (
		<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">{index + 1}</span>
	);
}

/** The questions attached to a subtest or a lesson, with reordering and single or bulk removal. */
export function AdminQuestionList({
	questions,
	owner,
	isPending,
	isRandom = false,
	removalNote,
	emptyAction,
	renderTitle,
	onRemove,
	onBulkRemove,
	onReorder,
}: {
	questions: QuestionListItem[];
	owner: "subtest" | "konten";
	isPending: boolean;
	/** Hides the drag handles, since the order has no effect. */
	isRandom?: boolean;
	/** What else removal changes, added to both confirmations. */
	removalNote?: string;
	emptyAction?: ReactNode;
	/** The link that opens the question, around its preview text. */
	renderTitle: (questionId: number, preview: ReactNode) => ReactNode;
	onRemove: (questionId: number) => Promise<void>;
	onBulkRemove: (questionIds: number[]) => Promise<void>;
	onReorder: (questionIds: number[]) => void;
}) {
	const [selection, setSelection] = useState<string[]>([]);
	const selectAllRef = useRef<HTMLButtonElement>(null);
	const rangeStart = useRef<string | null>(null);
	const allKeys = questions.map((item) => item.id.toString());
	const selectedKeys = allKeys.filter((key) => selection.includes(key));
	const selectedCount = selectedKeys.length;

	const handleSelectionChange: ComponentProps<typeof CheckboxGroup>["onValueChange"] = (next, { event }) => {
		const changedKeys = allKeys.filter((key) => next.includes(key) !== selectedKeys.includes(key));
		const [pressedKey] = changedKeys;
		const startIndex = allKeys.indexOf(rangeStart.current ?? "");
		rangeStart.current = changedKeys.length === 1 ? pressedKey : null;

		if (changedKeys.length !== 1 || startIndex === -1 || !event?.shiftKey) {
			setSelection(next);
			return;
		}
		const pressedIndex = allKeys.indexOf(pressedKey);
		const range = allKeys.slice(Math.min(startIndex, pressedIndex), Math.max(startIndex, pressedIndex) + 1);
		const outsideRange = next.filter((key) => !range.includes(key));
		setSelection(next.includes(pressedKey) ? [...outsideRange, ...range] : outsideRange);
	};

	const removalDescription = ["Soal tetap tersimpan di bank soal.", removalNote].filter(Boolean).join(" ");

	const clearSelection = () => {
		selectAllRef.current?.focus({ preventScroll: true });
		setSelection([]);
		rangeStart.current = null;
	};

	const removeSelected = async () => {
		const isRemoved = await confirm({
			title: `Lepas ${selectedCount} soal dari ${owner}?`,
			description: removalDescription,
			confirmLabel: `Lepas ${selectedCount} soal`,
			variant: "destructive",
			size: "xs",
			action: () => onBulkRemove(selectedKeys.map(Number)),
		});
		if (isRemoved) clearSelection();
	};

	if (!isPending && questions.length === 0) {
		return (
			<Card variant="flush">
				<Empty className="min-h-48">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<FileTextIcon />
						</EmptyMedia>
						<EmptyTitle>{owner === "subtest" ? "Subtest" : "Konten"} ini belum punya soal</EmptyTitle>
					</EmptyHeader>
					{emptyAction}
				</Empty>
			</Card>
		);
	}

	return (
		<CheckboxGroup
			aria-label={`Soal ${owner}`}
			value={selectedKeys}
			onValueChange={handleSelectionChange}
			allValues={allKeys}
			disabled={isPending}
		>
			<div className="bg-card sticky top-0 z-20 flex h-12 items-center justify-between gap-2">
				{/* eslint-disable-next-line design-tokens/on-scale -- adds the 1px row border so the checkboxes line up */}
				<label className="text-muted-foreground flex h-full cursor-(--cursor-interactive) items-center gap-2.5 pr-3 pl-4.25 text-xs select-none">
					<Checkbox ref={selectAllRef} parent aria-label="Pilih semua soal" />
					<span className="min-w-28 whitespace-nowrap tabular-nums">
						{selectedCount > 0 ? `${selectedCount} dipilih` : "Pilih semua"}
					</span>
				</label>
				<div
					inert={selectedCount === 0}
					className={cn(
						"flex shrink-0 items-center gap-1.5 transition-opacity duration-150 ease-(--ease-out) motion-reduce:transition-none",
						selectedCount === 0 && "pointer-events-none opacity-0",
					)}
				>
					<Button size="xs" variant="ghost" onClick={clearSelection}>
						Batal pilih
					</Button>
					<Button size="xs" variant="destructive" onClick={() => void removeSelected()}>
						Lepas soal
					</Button>
				</div>
			</div>

			{isPending ? (
				<div className="flex flex-col gap-2" aria-hidden>
					{Array.from({ length: 5 }).map((_, i) => (
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						<Item key={i.toString()} variant="outline" size="sm">
							<span className="border-input size-4 shrink-0 rounded-xs border" />
							{!isRandom && <span className="bg-muted size-8 shrink-0 rounded-sm border" />}
							<QuestionNumber index={i} />
							<ItemContent className="min-w-0">
								<TableRowStack
									title={
										<span className="flex h-lh items-center">
											<Skeleton className="h-3 w-full max-w-md" />
										</span>
									}
									subtitle={
										<span className="flex h-lh items-center">
											<Skeleton className="h-2.5 w-24" />
										</span>
									}
								/>
							</ItemContent>
						</Item>
					))}
				</div>
			) : (
				<SortableList
					items={questions}
					getKey={(item) => item.id.toString()}
					getLabel={getPreview}
					onReorder={(items) => onReorder(items.map((item) => item.id))}
				>
					{(item, index) => (
						<Item variant="outline" size="sm" selected={selectedKeys.includes(item.id.toString())}>
							<Checkbox
								value={item.id.toString()}
								aria-label={`Pilih soal nomor ${index + 1}`}
								className={rowCheckboxClassName}
							/>
							{!isRandom && <SortableHandle variant="boxed" />}
							<QuestionNumber index={index} />
							<ItemContent className="min-w-0">
								<TableRowStack
									title={renderTitle(item.id, <TiptapTextPreview content={item.content} fallback="(Konten kosong)" />)}
									subtitle={QUESTION_TYPE_SHORT_LABELS[item.type]}
								/>
							</ItemContent>
							<ItemActions>
								<AdminDeleteConfirm
									trigger={
										<Button
											variant="ghost-destructive"
											size="icon-xs"
											aria-label={`Lepas soal nomor ${index + 1} dari ${owner}`}
										>
											<LinkBreakIcon />
										</Button>
									}
									title={`Lepas soal nomor ${index + 1} dari ${owner}?`}
									description={removalDescription}
									confirmLabel="Lepas soal"
									onConfirm={() => onRemove(item.id)}
								/>
							</ItemActions>
						</Item>
					)}
				</SortableList>
			)}
		</CheckboxGroup>
	);
}
