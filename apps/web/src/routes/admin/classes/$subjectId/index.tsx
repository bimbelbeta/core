import { createFileRoute, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import {
	AdminBackLink,
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import type { ContentListItem } from "@/components/classes/classes-types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { gradeLabel } from "@/lib/formatter";
import { ContentsList } from "../-components/contents-list";
import { CreateContentDialog } from "../-components/create-content-dialog";
import { DeleteContentDialog } from "../-components/delete-content-dialog";
import { EditContentDialog } from "../-components/edit-content-dialog";
import { useReorderContents } from "../-hooks/use-reorder-contents";
import { useSubjectContents } from "../-hooks/use-subject-contents";

const searchSchema = type({
	"q?": "string",
	"after?": "string",
});

export const Route = createFileRoute("/admin/classes/$subjectId/")({
	staticData: { breadcrumb: "Subject", breadcrumbParent: { label: "Kelas", to: "/admin/classes" } },
	component: RouteComponent,
	validateSearch: searchSchema,
});

function RouteComponent() {
	const { subjectId, searchQuery, updateSearch, contents } = useSubjectContents();
	const handleReorder = useReorderContents(subjectId);
	const [createOpen, setCreateOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	const [editingItem, setEditingItem] = useState<ContentListItem | null>(null);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [deletingItem, setDeletingItem] = useState<ContentListItem | null>(null);

	if (contents.isPending && !contents.data) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminPageHeaderContent>
						<Skeleton className="h-7 w-48" />
					</AdminPageHeaderContent>
				</AdminPageHeader>
				<AdminPageContent>
					<div className="flex flex-col gap-2">
						{Array.from({ length: 5 }).map((_, i) => (
							// oxlint-disable-next-line react/no-array-index-key -- skeleton items
							<Skeleton key={i.toString()} className="h-14 w-full" />
						))}
					</div>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (contents.isError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminPageHeaderContent>
						<Typography variant="title">Subject tidak ditemukan</Typography>
					</AdminPageHeaderContent>
				</AdminPageHeader>
				<AdminPageContent>
					<Typography tone="destructive">Error: {contents.error.message}</Typography>
					<Button variant="outline" size="xs" onClick={() => contents.refetch()}>
						Coba lagi
					</Button>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!contents.data) return notFound();

	const subject = contents.data.subject;

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<AdminBackLink to="/admin/classes">Kembali ke kelas</AdminBackLink>
					<Typography variant="title">{subject.name}</Typography>
					<Typography variant="body" tone="muted">
						{gradeLabel(subject.category, subject.gradeLevel)}
					</Typography>
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<Button size="xs" onClick={() => setCreateOpen(true)}>
						Tambah konten
					</Button>
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminTableToolbar
					searchValue={searchQuery}
					onSearchChange={(value) => updateSearch({ q: value })}
					searchPlaceholder="Cari konten..."
					onReset={searchQuery ? () => updateSearch({ q: "" }) : undefined}
				/>

				<ContentsList
					items={contents.data.items}
					isPending={contents.isPending}
					subjectId={subjectId}
					searchQuery={searchQuery}
					showCount={Boolean(searchQuery)}
					hasMore={!!contents.data.pageInfo?.hasNextPage}
					onLoadMore={() => updateSearch({ after: contents.data?.pageInfo?.endCursor ?? undefined })}
					onEdit={(item) => {
						setEditingItem(item);
						setEditOpen(true);
					}}
					onDelete={(item) => {
						setDeletingItem(item);
						setDeleteOpen(true);
					}}
					onReorder={handleReorder}
				/>
			</AdminPageContent>

			<CreateContentDialog
				subjectId={subjectId}
				nextOrder={Math.max(0, ...contents.data.items.map((item) => item.order ?? 0)) + 1}
				open={createOpen}
				onOpenChange={setCreateOpen}
			/>
			<EditContentDialog item={editingItem} open={editOpen} onOpenChange={setEditOpen} />
			<DeleteContentDialog item={deletingItem} open={deleteOpen} onOpenChange={setDeleteOpen} />
		</AdminPageRoot>
	);
}
