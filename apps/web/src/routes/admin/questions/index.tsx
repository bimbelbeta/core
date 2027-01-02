import { QUESTION_TYPES, SUBJECT_CATEGORIES } from "@bimbelbeta/contract/common/constants";
import type { QuestionType, SubjectCategory } from "@bimbelbeta/contract/common/constants";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { Button } from "@/components/ui/button";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Typography } from "@/components/ui/typography";
import { QUESTION_TYPE_LABELS, SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import type { PaginationSearchParams } from "@/lib/search-params";
import { parseOptionalEnum, parseOptionalString, parsePaginationSearch } from "@/lib/search-params";
import { QuestionRow } from "./-components/question-row";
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
		handleNext,
		handlePrevious,
		handleReset,
	} = useQuestionsSearch();
	const { search, questionType, category, tag } = searchParams;
	const hasFilters = Boolean(search || questionType || category || tag);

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
					}
				/>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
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
							columns={3}
						>
							{data?.items.map((item) => (
								<QuestionRow key={item.id} question={item} />
							))}
						</AdminTableBody>
					</AdminTable>

					<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
				</AdminTableRoot>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
