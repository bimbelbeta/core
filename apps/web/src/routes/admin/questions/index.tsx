import { QUESTION_TYPES, SUBJECT_CATEGORIES } from "@bimbelbeta/contract/common/constants";
import type { QuestionType, SubjectCategory } from "@bimbelbeta/contract/common/constants";
import { XIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { ComponentProps } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { prefetchTiptapEditor } from "@/components/tiptap/prefetch-tiptap-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { QUESTION_TYPE_LABELS, SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import type { PaginationSearchParams } from "@/lib/search-params";
import { parseOptionalEnum, parseOptionalString, parsePaginationSearch } from "@/lib/search-params";
import { BulkAddToSubtestDialog } from "./-components/bulk-add-to-subtest-dialog";
import { QuestionRow } from "./-components/question-row";
import { QuestionTagFilter } from "./-components/question-tag-filter";
import { useQuestionsSearch } from "./-hooks/use-questions-search";

interface QuestionsSearchParams extends PaginationSearchParams {
	search?: string;
	type?: QuestionType;
	category?: SubjectCategory;
	tag?: string;
}

export const Route = createFileRoute("/admin/questions/")({
	staticData: { breadcrumb: "Bank soal" },
	component: QuestionsListPage,
	validateSearch: (rawSearch: Record<string, unknown>): QuestionsSearchParams => ({
		...parsePaginationSearch(rawSearch),
		search: parseOptionalString(rawSearch.search),
		type: parseOptionalEnum(QUESTION_TYPES, rawSearch.type),
		category: parseOptionalEnum(SUBJECT_CATEGORIES, rawSearch.category),
		tag: parseOptionalString(rawSearch.tag),
	}),
});

function QuestionsListPage() {
	const {
		data,
		tableState,
		pageInfo,
		searchParams,
		handleSearch,
		handleTypeChange,
		handleCategoryChange,
		handleTagChange,
		handleNext,
		handlePrevious,
		handleReset,
	} = useQuestionsSearch();
	const { search, questionType, category, tag } = searchParams;
	const hasFilters = Boolean(search || questionType || category || tag);

	const [selection, setSelection] = useState<string[]>([]);
	const [bulkAddOpen, setBulkAddOpen] = useState(false);
	const selectAllRef = useRef<HTMLButtonElement>(null);
	const rangeStart = useRef<string | null>(null);

	const allKeys = data?.items.map((item) => item.id.toString()) ?? [];
	const selectedKeys = allKeys.filter((key) => selection.includes(key));
	const selectedCount = selectedKeys.length;
	const selectedIds = selectedKeys.map(Number);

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

	const clearSelection = () => {
		selectAllRef.current?.focus({ preventScroll: true });
		setSelection([]);
		rangeStart.current = null;
	};

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<Button
						size="xs"
						render={
							<Link to="/admin/questions/create" onMouseEnter={prefetchTiptapEditor} onFocus={prefetchTiptapEditor} />
						}
					>
						Tambah soal
					</Button>
				}
			>
				<Typography variant="page">Bank soal</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={search ?? ""}
					onChange={handleSearch}
					placeholder="Cari soal..."
					onReset={
						hasFilters
							? () => {
									handleReset();
								}
							: undefined
					}
					filters={
						<>
							<FilterMenu
								fields={[
									{
										key: "type",
										label: "Tipe",
										value: questionType ?? "all",
										onValueChange: handleTypeChange,
										options: Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => ({ value, label })),
									},
									{
										key: "category",
										label: "Kategori",
										value: category ?? "all",
										onValueChange: handleCategoryChange,
										options: Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
									},
								]}
							/>
							<QuestionTagFilter value={tag ?? ""} onChange={handleTagChange} />
						</>
					}
				/>

				{tag && (
					<div className="flex flex-wrap items-center gap-2">
						<span className="text-muted-foreground text-meta">Filter tag:</span>
						<div className="flex items-center gap-1">
							<Badge variant="outline">{tag}</Badge>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label={`Hapus filter tag ${tag}`}
								onClick={() => handleTagChange(undefined)}
							>
								<XIcon />
							</Button>
						</div>
					</div>
				)}

				<CheckboxGroup
					aria-label="Pilih soal"
					value={selectedKeys}
					onValueChange={handleSelectionChange}
					allValues={allKeys}
					disabled={tableState.isLoading || allKeys.length === 0}
				>
					<AdminTableRoot>
						{selectedCount > 0 && (
							<div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
								<span className="text-meta font-medium tabular-nums">{formatCount(selectedCount)} soal dipilih</span>
								<div className="flex items-center gap-1.5">
									<Button size="xs" variant="ghost" onClick={clearSelection}>
										Batal pilih
									</Button>
									<Button size="xs" onClick={() => setBulkAddOpen(true)}>
										Tambahkan ke subtest
									</Button>
								</div>
							</div>
						)}

						<AdminTable className="table-fixed">
							<AdminTableHeader>
								<AdminTableHead className="w-11">
									<Checkbox ref={selectAllRef} parent aria-label="Pilih semua soal" />
								</AdminTableHead>
								<AdminTableHead>Soal</AdminTableHead>
								<AdminTableHead className="hidden w-32 text-right sm:table-cell">Dibuat</AdminTableHead>
								<AdminTableActionsHead />
							</AdminTableHeader>
							<AdminTableBody
								{...tableState}
								emptyMessage={hasFilters ? "Tidak ada soal yang cocok dengan filter ini" : "Bank soal masih kosong"}
								onResetFilters={hasFilters ? handleReset : undefined}
								emptyAction={
									<Button size="xs" render={<Link to="/admin/questions/create" />}>
										Tambah soal
									</Button>
								}
								columns={4}
							>
								{data?.items.map((item) => (
									<QuestionRow key={item.id} question={item} selected={selectedKeys.includes(item.id.toString())} />
								))}
							</AdminTableBody>
						</AdminTable>

						<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
					</AdminTableRoot>
				</CheckboxGroup>

				<BulkAddToSubtestDialog
					open={bulkAddOpen}
					onOpenChange={setBulkAddOpen}
					questionIds={selectedIds}
					onSuccess={clearSelection}
				/>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
