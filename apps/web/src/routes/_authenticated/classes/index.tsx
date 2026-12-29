import { SUBJECT_CATEGORIES } from "@bimbelbeta/contract/common/constants";
import type { SubjectCategory } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import type { SubjectFilter } from "@/components/classes/classes-types";
import { SubjectCardSkeleton } from "@/components/classes/subject-card";
import { SubjectFilters } from "@/components/classes/subject-filters";
import { SubjectHeader } from "@/components/classes/subject-header";
import { SubjectList } from "@/components/classes/subject-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Typography } from "@/components/ui/typography";
import { buildSubjectSearchUpdates, useSubjectListQuery } from "@/hooks/use-subject-list";
import { parseOptionalEnum, parseOptionalString } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";

type ClassesSearchParams = {
	q?: string;
	category?: SubjectCategory;
};

export const Route = createFileRoute("/_authenticated/classes/")({
	validateSearch: (rawSearch: Record<string, unknown>): ClassesSearchParams => ({
		q: parseOptionalString(rawSearch.q),
		category: parseOptionalEnum(SUBJECT_CATEGORIES, rawSearch.category),
	}),
	head: () => ({
		meta: createMeta({
			title: "Kelas",
			description: "Ikuti kelas belajar Bimbel Beta untuk meningkatkan pengetahuan.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { q: searchQuery = "", category } = Route.useSearch();
	const activeFilter: SubjectFilter = category ?? "all";
	const hasFilters = Boolean(searchQuery || category);

	const navigate = Route.useNavigate();
	const updateSearch = (updates: { q?: string; category?: SubjectCategory }) => {
		void navigate({ search: buildSubjectSearchUpdates({ q: searchQuery, category }, updates) });
	};

	const subjectsQuery = useSubjectListQuery(activeFilter, searchQuery);

	return (
		<>
			<SubjectHeader />

			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<SubjectFilters
					activeFilter={activeFilter}
					onChange={(category) => updateSearch({ category: category === "all" ? undefined : category })}
				/>
				<div className="w-full sm:w-62.5">
					<SearchInput
						value={searchQuery}
						onChange={(query) => updateSearch({ q: query })}
						placeholder="Cari kelas..."
					/>
				</div>
			</div>

			<div className="space-y-3">
				{searchQuery && <Typography>Hasil pencarian “{searchQuery}”</Typography>}

				{!subjectsQuery.data && subjectsQuery.isPending && (
					<div className="space-y-3">
						{Array.from({ length: 6 }).map((_, i) => (
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							<SubjectCardSkeleton key={i.toString()} />
						))}
					</div>
				)}

				{subjectsQuery.isLoadingError && (
					<Card variant="panel">
						<ErrorState title="Daftar kelas gagal dimuat" error={subjectsQuery.error} onRetry={subjectsQuery.refetch} />
					</Card>
				)}

				{subjectsQuery.data && subjectsQuery.data.items.length === 0 && (
					<Card variant="panel">
						<EmptyState
							title="Tidak ada kelas ditemukan"
							desc="Coba ubah kata kunci pencarian atau pilih kategori lain."
							action={
								hasFilters ? (
									<Button variant="outline" onClick={() => updateSearch({ q: undefined, category: undefined })}>
										Hapus filter
									</Button>
								) : undefined
							}
						/>
					</Card>
				)}

				{subjectsQuery.data && subjectsQuery.data.items.length > 0 && (
					<SubjectList items={subjectsQuery.data.items} category={category} />
				)}
			</div>
		</>
	);
}
