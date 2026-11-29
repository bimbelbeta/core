import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import {
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import { AdminTablePaginationWrapper, AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { PaginationButtons } from "@/components/admin/pagination-buttons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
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
		searchParams,
		handleSearch,
		handleTypeChange,
		handleCategoryChange,
		handleNext,
		handlePrevious,
		handleReset,
	} = useQuestionsSearch();
	const { after, before, limit, search, questionType, category, tag } = searchParams;
	const hasFilters = Boolean(search || questionType || category || tag);

	const { data, isLoading, isError, refetch } = useQuery(
		orpc.admin.tryout.questions.list.queryOptions({
			input: {
				after,
				before,
				limit,
				search: search ?? undefined,
				type: questionType,
				category,
				tag,
			},
		}),
	);

	const pageInfo = data?.pageInfo;

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<Typography variant="title">Bank soal</Typography>
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<Button asChild size="xs">
						<Link to="/admin/questions/create">Tambah soal</Link>
					</Button>
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminTableToolbar
					searchValue={search ?? ""}
					onSearchChange={handleSearch}
					searchPlaceholder="Cari soal..."
					onReset={
						hasFilters
							? () => {
									handleReset();
								}
							: undefined
					}
				>
					<Select value={questionType ?? "all"} onValueChange={handleTypeChange}>
						<SelectTrigger className="w-full sm:w-40">
							<SelectValue placeholder="Semua tipe" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Semua tipe</SelectItem>
							<SelectItem value="multiple_choice">{QUESTION_TYPE_LABELS.multiple_choice}</SelectItem>
							<SelectItem value="multiple_choice_complex">{QUESTION_TYPE_LABELS.multiple_choice_complex}</SelectItem>
							<SelectItem value="essay">{QUESTION_TYPE_LABELS.essay}</SelectItem>
						</SelectContent>
					</Select>
					<Select value={category ?? "all"} onValueChange={handleCategoryChange}>
						<SelectTrigger className="w-full sm:w-40">
							<SelectValue placeholder="Semua kategori" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Semua kategori</SelectItem>
							{Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => (
								<SelectItem key={value} value={value}>
									{label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</AdminTableToolbar>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="pl-3">Soal</AdminTableHead>
							<AdminTableHead className="hidden w-32 text-right sm:table-cell">Dibuat</AdminTableHead>
							<AdminTableHead className="w-16 text-right">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isError={isError}
							onRetry={() => refetch()}
							isEmpty={!isLoading && !isError && data?.items.length === 0}
							emptyMessage={hasFilters ? "Tidak ada soal yang cocok dengan filter ini." : "Bank soal masih kosong."}
							emptyAction={
								hasFilters ? (
									<Button variant="outline" size="xs" onClick={handleReset}>
										Hapus filter
									</Button>
								) : (
									<Button asChild size="xs">
										<Link to="/admin/questions/create">Tambah soal</Link>
									</Button>
								)
							}
							columns={3}
						>
							{data?.items.map((q) => (
								<QuestionRow key={q.id} question={q} />
							))}
						</AdminTableBody>
					</AdminTable>

					{data && pageInfo?.totalCount !== undefined && (
						<AdminTablePaginationWrapper>
							<PaginationButtons
								onPrevious={() => pageInfo?.startCursor && handlePrevious(pageInfo.startCursor)}
								onNext={() => pageInfo?.endCursor && handleNext(pageInfo.endCursor)}
								hasPrevious={!!pageInfo?.hasPreviousPage}
								hasNext={!!pageInfo?.hasNextPage}
								totalCount={pageInfo?.totalCount}
							/>
						</AdminTablePaginationWrapper>
					)}
				</AdminTableRoot>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
