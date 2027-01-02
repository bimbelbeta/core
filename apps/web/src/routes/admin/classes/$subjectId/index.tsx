import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import {
	AdminBackLink,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminTitleSkeleton,
} from "@/components/admin/admin-page";
import type { ContentListItem } from "@/components/classes/classes-types";
import { ErrorState } from "@/components/shared/error-state";
import { LoadMore } from "@/components/shared/load-more";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Typography } from "@/components/ui/typography";
import { gradeLabel } from "@/lib/formatter";
import { parseOptionalString } from "@/lib/search-params";
import { CreateContentDialog, DeleteContentDialog, EditContentDialog } from "../-components/content-dialogs";
import { ContentRowSkeleton, ContentsList } from "../-components/contents-list";
import { useReorderContents } from "../-hooks/use-reorder-contents";
import { useSubjectContents } from "../-hooks/use-subject-contents";

export const Route = createFileRoute("/admin/classes/$subjectId/")({
	staticData: { breadcrumb: "Detail kelas", breadcrumbParent: { label: "Kelas", to: "/admin/classes" } },
	validateSearch: (search: Record<string, unknown>): { q?: string; after?: string } => ({
		q: parseOptionalString(search.q),
		after: parseOptionalString(search.after),
	}),
	remountDeps: ({ params }) => params,
	component: RouteComponent,
});

type ActiveDialog =
	{ kind: "create" } | { kind: "edit"; item: ContentListItem } | { kind: "delete"; item: ContentListItem };

function RouteComponent() {
	const { subjectId, searchQuery, updateSearch, contents } = useSubjectContents();
	const handleReorder = useReorderContents(subjectId);
	const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null);
	const closeDialog = (open: boolean) => {
		if (!open) setActiveDialog(null);
	};

	if (contents.isPending && !contents.data) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminTitleSkeleton />
				</AdminPageHeader>
				<AdminPageContent>
					<div className="flex flex-col gap-2">
						{Array.from({ length: 5 }).map((_, i) => (
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							<ContentRowSkeleton key={i.toString()} index={i} />
						))}
					</div>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (contents.isLoadingError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackLink to="/admin/classes">Kembali ke kelas</AdminBackLink>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Kelas gagal dimuat" error={contents.error} onRetry={contents.refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	const firstPage = contents.data?.pages[0];
	if (!firstPage) throw notFound();

	const subject = firstPage.subject;
	const items = contents.data.pages.flatMap((page) => page.items);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<Button size="xs" onClick={() => setActiveDialog({ kind: "create" })}>
						Tambah konten
					</Button>
				}
			>
				<AdminBackLink to="/admin/classes">Kembali ke kelas</AdminBackLink>
				<Typography variant="page">{subject.name}</Typography>
				<Typography variant="body" tone="muted">
					{gradeLabel(subject.category, subject.gradeLevel)}
				</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={searchQuery}
					onChange={(value) => updateSearch({ q: value })}
					placeholder="Cari konten..."
				/>

				<div className="flex flex-col gap-2">
					<ContentsList
						items={items}
						isPending={contents.isPending}
						subjectId={subjectId}
						searchQuery={searchQuery}
						showCount={Boolean(searchQuery)}
						onEdit={(item) => setActiveDialog({ kind: "edit", item })}
						onDelete={(item) => setActiveDialog({ kind: "delete", item })}
						onReorder={handleReorder}
					/>
					<LoadMore query={contents} errorTitle="Konten berikutnya gagal dimuat">
						<ContentRowSkeleton index={items.length} />
					</LoadMore>
				</div>
			</AdminPageContent>

			<CreateContentDialog subjectId={subjectId} open={activeDialog?.kind === "create"} onOpenChange={closeDialog} />
			<EditContentDialog
				item={activeDialog?.kind === "edit" ? activeDialog.item : null}
				open={activeDialog?.kind === "edit"}
				onOpenChange={closeDialog}
			/>
			<DeleteContentDialog
				item={activeDialog?.kind === "delete" ? activeDialog.item : null}
				open={activeDialog?.kind === "delete"}
				onOpenChange={closeDialog}
			/>
		</AdminPageRoot>
	);
}
