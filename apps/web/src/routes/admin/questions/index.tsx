import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { Button } from "@/components/ui/button";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Typography } from "@/components/ui/typography";
import { QUESTION_TYPE_LABELS, SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { QuestionRow } from "./-components/question-row";
import { useQuestionsSearch } from "./-hooks/use-questions-search";

const searchSchema = type({
	"...": PaginationInputSchema,
	"search?": "string",
	"type?": QuestionTypeSchema,
	"category?": SubjectCategorySchema,
	"tag?": "string",
});

export const Route = createFileRoute("/admin/questions/")({
	staticData: { breadcrumb: "Bank soal" },
	component: QuestionsListPage,
	validateSearch: searchSchema,
});

function QuestionsListPage() {
	const {
		data,
		isLoading,
		isPlaceholderData,
		isLoadingError,
		error,
		refetch,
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
					<Button size="xs" render={<Link to="/admin/questions/create" />}>
						Tambah soal
					</Button>
				}
			>
				<Typography variant="title">Bank soal</Typography>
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
							<AdminTableHead className="w-16 text-right">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isPlaceholderData={isPlaceholderData}
							isError={isLoadingError}
							error={error}
							onRetry={refetch}
							isEmpty={!isLoading && data?.items.length === 0}
							emptyMessage={hasFilters ? "Tidak ada soal yang cocok dengan filter ini" : "Bank soal masih kosong"}
							emptyAction={
								hasFilters ? (
									<Button variant="outline" size="xs" onClick={handleReset}>
										Hapus filter
									</Button>
								) : (
									<Button size="xs" render={<Link to="/admin/questions/create" />}>
										Tambah soal
									</Button>
								)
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
