import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { ROLES } from "@bimbelbeta/contract/common/roles";
import { DotsThreeIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import {
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { AdminChip } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import type { SubjectFilter, SubjectListItem } from "@/components/classes/classes-types";
import { CreateSubjectDialog } from "@/components/classes/create-subject-dialog";
import { DeleteSubjectDialog } from "@/components/classes/delete-subject-dialog";
import { EditSubjectDialog } from "@/components/classes/edit-subject-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { gradeLabel } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { createMeta } from "@/lib/seo-utils";
import { cn } from "@/lib/utils";

const searchSchema = type({
	"q?": "string",
	"category?": SubjectCategorySchema,
});

export const Route = createFileRoute("/admin/classes/")({
	staticData: { breadcrumb: "Kelas" },
	validateSearch: searchSchema,
	head: () => ({
		meta: createMeta({
			title: "Kelas",
			description: "Upgrade ke premium untuk akses penuh ke semua fitur dan materi bimbelbeta.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const [createOpen, setCreateOpen] = useState(false);
	const [editingSubject, setEditingSubject] = useState<SubjectListItem | null>(null);
	const [deletingSubject, setDeletingSubject] = useState<SubjectListItem | null>(null);
	const { session } = Route.useRouteContext();
	const userRole = session?.user?.role;
	const isAdmin = userRole === ROLES.ADMIN || userRole === ROLES.SUPER_ADMIN;

	const { q = "", category } = Route.useSearch();
	const searchQuery = q;
	const activeFilter: SubjectFilter = category ?? "all";
	const hasFilters = Boolean(searchQuery || category);

	const navigate = Route.useNavigate();
	const updateSearch = (updates: { q?: string; category?: SubjectCategory }) => {
		navigate({
			search: {
				q: "q" in updates ? updates.q || undefined : q || undefined,
				category: "category" in updates ? updates.category : category,
			},
		});
	};

	const subjectsQuery = useQuery({
		...orpc.subject.list.queryOptions({
			input: {
				category: activeFilter === "all" ? undefined : activeFilter,
				search: searchQuery || undefined,
			},
		}),
		placeholderData: (previousData) => previousData,
		staleTime: 1000 * 60 * 5,
	});

	const items = subjectsQuery.data?.items ?? [];

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<Typography variant="title">Kelas</Typography>
					{subjectsQuery.data && (
						<Typography variant="body" tone="muted">
							{items.length} subject
						</Typography>
					)}
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					{isAdmin && (
						<Button size="xs" onClick={() => setCreateOpen(true)}>
							Tambah subject
						</Button>
					)}
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<ClassesTableContent
				searchQuery={searchQuery}
				activeFilter={activeFilter}
				hasFilters={hasFilters}
				isAdmin={isAdmin}
				items={items}
				isLoading={subjectsQuery.isPending && !subjectsQuery.data}
				isError={subjectsQuery.isError}
				isEmpty={!subjectsQuery.isPending && !subjectsQuery.isError && items.length === 0}
				onUpdateSearch={updateSearch}
				onRetry={() => subjectsQuery.refetch()}
				onOpenCreate={() => setCreateOpen(true)}
				onEdit={setEditingSubject}
				onDelete={setDeletingSubject}
			/>

			{isAdmin && (
				<SubjectDialogs
					createOpen={createOpen}
					onCreateOpenChange={setCreateOpen}
					defaultCategory={activeFilter === "all" ? undefined : activeFilter}
					editingSubject={editingSubject}
					onCloseEdit={() => setEditingSubject(null)}
					deletingSubject={deletingSubject}
					onCloseDelete={() => setDeletingSubject(null)}
				/>
			)}
		</AdminPageRoot>
	);
}

function ClassesTableContent({
	searchQuery,
	activeFilter,
	hasFilters,
	isAdmin,
	items,
	isLoading,
	isError,
	isEmpty,
	onUpdateSearch,
	onRetry,
	onOpenCreate,
	onEdit,
	onDelete,
}: {
	searchQuery: string;
	activeFilter: SubjectFilter;
	hasFilters: boolean;
	isAdmin: boolean;
	items: SubjectListItem[];
	isLoading: boolean;
	isError: boolean;
	isEmpty: boolean;
	onUpdateSearch: (updates: { q?: string; category?: SubjectCategory }) => void;
	onRetry: () => void;
	onOpenCreate: () => void;
	onEdit: (subject: SubjectListItem) => void;
	onDelete: (subject: SubjectListItem) => void;
}) {
	return (
		<AdminPageContent>
			<AdminTableToolbar
				searchValue={searchQuery}
				onSearchChange={(value) => onUpdateSearch({ q: value })}
				searchPlaceholder="Cari kelas..."
				onReset={hasFilters ? () => onUpdateSearch({ q: undefined, category: undefined }) : undefined}
			>
				<FilterMenu
					fields={[
						{
							key: "category",
							label: "Kategori",
							value: activeFilter,
							onValueChange: (value) =>
								onUpdateSearch({ category: SubjectCategorySchema.allows(value) ? value : undefined }),
							options: Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => ({
								value,
								label: <AdminChip>{label}</AdminChip>,
							})),
						},
					]}
				/>
			</AdminTableToolbar>

			<AdminTableRoot>
				<AdminTable>
					<AdminTableHeader>
						<AdminTableHead>Subject</AdminTableHead>
						<AdminTableHead className="hidden w-32 sm:table-cell">Kategori</AdminTableHead>
						<AdminTableHead className="hidden w-36 sm:table-cell">Dibuka</AdminTableHead>
						<AdminTableHead className="text-right">
							<span className="sr-only">Aksi</span>
						</AdminTableHead>
					</AdminTableHeader>
					<AdminTableBody
						isLoading={isLoading}
						isError={isError}
						onRetry={onRetry}
						isEmpty={isEmpty}
						emptyMessage={hasFilters ? "Tidak ada kelas yang cocok dengan filter ini." : "Belum ada kelas."}
						emptyAction={
							isAdmin && !hasFilters ? (
								<Button size="xs" onClick={onOpenCreate}>
									Tambah subject
								</Button>
							) : undefined
						}
						columns={4}
					>
						{items.map((subject) => (
							<SubjectRow
								key={subject.id}
								subject={subject}
								isAdmin={isAdmin}
								onEdit={() => onEdit(subject)}
								onDelete={() => onDelete(subject)}
							/>
						))}
					</AdminTableBody>
				</AdminTable>
			</AdminTableRoot>
		</AdminPageContent>
	);
}

function SubjectRow({
	subject,
	isAdmin,
	onEdit,
	onDelete,
}: {
	subject: SubjectListItem;
	isAdmin: boolean;
	onEdit: () => void;
	onDelete: () => void;
}) {
	return (
		<AdminTableRow>
			<AdminTableCell>
				<TableRowStack
					title={
						<Link
							to={isAdmin ? "/admin/classes/$subjectId" : "/classes/$subjectId"}
							params={{ subjectId: subject.id.toString() }}
							className={cn(tableRowLinkClass, "line-clamp-2")}
						>
							{subject.name}
						</Link>
					}
					subtitle={gradeLabel(subject.category, subject.gradeLevel)}
				/>
			</AdminTableCell>
			<AdminTableCell className="hidden sm:table-cell">
				<AdminChip>{subject.category}</AdminChip>
			</AdminTableCell>
			<AdminTableCell variant="muted" className="hidden sm:table-cell">
				{subject.hasViewed ? "Sudah dibuka" : "—"}
			</AdminTableCell>
			<AdminTableCell className="relative z-10 text-right">
				<div className="flex items-center justify-end">
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="ghost" size="icon-xs" aria-label={`Aksi untuk ${subject.name}`}>
								<DotsThreeIcon className="size-4" weight="bold" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem asChild>
								<Link to="/admin/classes/$subjectId" params={{ subjectId: subject.id.toString() }}>
									Buka subject
								</Link>
							</DropdownMenuItem>
							{isAdmin && (
								<>
									<DropdownMenuItem onSelect={onEdit}>
										<PencilSimpleIcon className="size-4" /> Edit subject
									</DropdownMenuItem>
									<DropdownMenuItem variant="destructive" onSelect={onDelete}>
										<TrashIcon className="size-4" /> Hapus subject
									</DropdownMenuItem>
								</>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</AdminTableCell>
		</AdminTableRow>
	);
}

function SubjectDialogs({
	createOpen,
	onCreateOpenChange,
	defaultCategory,
	editingSubject,
	onCloseEdit,
	deletingSubject,
	onCloseDelete,
}: {
	createOpen: boolean;
	onCreateOpenChange: (open: boolean) => void;
	defaultCategory?: SubjectCategory;
	editingSubject: SubjectListItem | null;
	onCloseEdit: () => void;
	deletingSubject: SubjectListItem | null;
	onCloseDelete: () => void;
}) {
	return (
		<>
			<CreateSubjectDialog open={createOpen} onOpenChange={onCreateOpenChange} defaultCategory={defaultCategory} />
			{editingSubject && (
				<EditSubjectDialog
					open={Boolean(editingSubject)}
					onOpenChange={(open) => {
						if (!open) onCloseEdit();
					}}
					subject={editingSubject}
				/>
			)}
			{deletingSubject && (
				<DeleteSubjectDialog
					open={Boolean(deletingSubject)}
					onOpenChange={(open) => {
						if (!open) onCloseDelete();
					}}
					subject={deletingSubject}
				/>
			)}
		</>
	);
}
