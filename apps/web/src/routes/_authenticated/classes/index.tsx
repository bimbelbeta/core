import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { ROLES } from "@bimbelbeta/contract/common/roles";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import type { SubjectFilter } from "@/components/classes/classes-types";
import { CreateSubjectDialog } from "@/components/classes/create-subject-dialog";
import { SubjectFilters } from "@/components/classes/subject-filters";
import { SubjectHeader } from "@/components/classes/subject-header";
import { SubjectList } from "@/components/classes/subject-list";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { buildSubjectSearchUpdates, useSubjectListQuery } from "@/hooks/use-subject-list";
import { createMeta } from "@/lib/seo-utils";

const searchSchema = type({
	"q?": "string",
	"category?": SubjectCategorySchema,
});

export const Route = createFileRoute("/_authenticated/classes/")({
	validateSearch: searchSchema,
	head: () => ({
		meta: createMeta({
			title: "Kelas",
			description: "Ikuti kelas belajar bimbelbeta untuk meningkatkan pengetahuan.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const [createOpen, setCreateOpen] = useState(false);
	const { session } = Route.useRouteContext();
	const userRole = session?.user?.role;
	const isAdmin = userRole === ROLES.ADMIN;

	const { q: searchQuery = "", category } = Route.useSearch();
	const activeFilter: SubjectFilter = category ?? "all";

	const navigate = Route.useNavigate();
	const updateSearch = (updates: { q?: string; category?: SubjectCategory }) => {
		navigate({ search: buildSubjectSearchUpdates({ q: searchQuery, category }, updates) });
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
					<SearchInput value={searchQuery} onChange={(query) => updateSearch({ q: query })} placeholder="Cari" />
				</div>
			</div>

			<div className="space-y-3.5">
				{searchQuery && <Typography>Hasil Pencarian “{searchQuery}”</Typography>}

				{!subjectsQuery.data && subjectsQuery.isPending && (
					<div className="flex h-full flex-col gap-2">
						{Array.from({ length: 9 }).map((_, i) => (
							// oxlint-disable-next-line react/no-array-index-key -- skeleton items
							<Skeleton key={i.toString()} className="h-21 w-full" />
						))}
					</div>
				)}

				{subjectsQuery.isError && <Typography tone="destructive">Error: {subjectsQuery.error.message}</Typography>}

				{subjectsQuery.data && subjectsQuery.data.items.length === 0 && (
					<EmptyState title="Hasil tidak ditemukan," desc="Coba gunakan keyword lain" />
				)}

				{subjectsQuery.data && subjectsQuery.data.items.length > 0 && (
					<SubjectList
						items={subjectsQuery.data.items}
						isLoading={subjectsQuery.isPending}
						error={subjectsQuery.isError ? subjectsQuery.error.message : undefined}
					/>
				)}
			</div>
			{isAdmin && (
				<CreateSubjectDialog
					open={createOpen}
					onOpenChange={setCreateOpen}
					defaultCategory={activeFilter === "all" ? undefined : activeFilter}
				/>
			)}
		</>
	);
}
