import { ROLES, SUBJECT_CATEGORIES } from "@bimbelbeta/contract/common/constants";
import type { SubjectCategory } from "@bimbelbeta/contract/common/constants";
import { ArrowsDownUpIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { AdminRowActions, AdminRowDeleteItem, AdminRowLinkItem } from "@/components/admin/admin-row-actions";
import { AdminChip } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableActionsCell,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import type { SubjectFilter, SubjectListItem } from "@/components/classes/classes-types";
import { CreateSubjectDialog } from "@/components/classes/create-subject-dialog";
import { DeleteSubjectDialog } from "@/components/classes/delete-subject-dialog";
import { EditSubjectDialog } from "@/components/classes/edit-subject-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { Item, ItemContent } from "@/components/ui/item";
import { SearchInput } from "@/components/ui/search-input";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { buildSubjectSearchUpdates, useSubjectListQuery } from "@/hooks/use-subject-list";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount, gradeLabel } from "@/lib/formatter";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { parseOptionalEnum, parseOptionalString } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { cn } from "@/lib/utils";
import { useReorderSubjects } from "./-hooks/use-reorder-subjects";

type AdminClassesSearch = {
	q?: string;
	category?: SubjectCategory;
};

export const Route = createFileRoute("/admin/classes/")({
	staticData: { breadcrumb: "Kelas" },
	validateSearch: (search: Record<string, unknown>): AdminClassesSearch => ({
		q: parseOptionalString(search.q),
		category: parseOptionalEnum(SUBJECT_CATEGORIES, search.category),
	}),
	head: () => ({
		meta: createMeta({
			title: "Kelas",
			description: "Kelola daftar mata pelajaran dan materi kelas Bimbel Beta.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const [createOpen, setCreateOpen] = useState(false);
	const [isReordering, setIsReordering] = useState(false);
	const [editingSubject, setEditingSubject] = useState<SubjectListItem | null>(null);
	const [deletingSubject, setDeletingSubject] = useState<SubjectListItem | null>(null);
	const { session } = Route.useRouteContext();
	const userRole = session?.user?.role;
	const isAdmin = userRole === ROLES.ADMIN || userRole === ROLES.SUPER_ADMIN;

	const { q: query = "", category } = Route.useSearch();
	const searchQuery = query;
	const activeFilter: SubjectFilter = category ?? "all";
	const hasFilters = Boolean(searchQuery || category);

	const navigate = Route.useNavigate();
	const updateSearch = (updates: { q?: string; category?: SubjectCategory }) => {
		void navigate({ search: buildSubjectSearchUpdates({ q: query, category }, updates) });
	};

	const subjectsQuery = useSubjectListQuery(activeFilter, searchQuery);
	const reorderSubjects = useReorderSubjects();

	const items = subjectsQuery.data?.items ?? [];
	const canReorder = isAdmin && !hasFilters && items.length > 1;
	const showReorderList = isReordering && canReorder;

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					isAdmin && (
						<div className="flex items-center gap-2">
							{showReorderList ? (
								<Button size="xs" variant="outline" onClick={() => setIsReordering(false)}>
									Selesai
								</Button>
							) : (
								<>
									{canReorder && (
										<Button size="xs" variant="outline" onClick={() => setIsReordering(true)}>
											<ArrowsDownUpIcon /> Ubah urutan
										</Button>
									)}
									<Button size="xs" onClick={() => setCreateOpen(true)}>
										Tambah kelas
									</Button>
								</>
							)}
						</div>
					)
				}
			>
				<Typography variant="page">Kelas</Typography>
			</AdminPageHeader>

			{showReorderList ? (
				<AdminPageContent>
					<Typography variant="caption">
						Seret pegangan, atau tekan Spasi lalu panah, untuk mengubah urutan kelas.
					</Typography>
					<SortableList
						items={items}
						getKey={(subject) => subject.id.toString()}
						getLabel={(subject) => subject.name}
						onReorder={reorderSubjects}
					>
						{(subject, index) => (
							<Item variant="outline" size="sm">
								<SortableHandle variant="boxed" />
								<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">
									{index + 1}
								</span>
								<ItemContent className="min-w-0">
									<TableRowStack
										title={<span className="line-clamp-1">{subject.name}</span>}
										subtitle={
											subject.category === "utbk"
												? SUBJECT_CATEGORY_LABELS.utbk
												: gradeLabel(subject.category, subject.gradeLevel)
										}
									/>
								</ItemContent>
								<span className="text-muted-foreground hidden shrink-0 text-xs tabular-nums sm:inline">
									{formatCount(subject.totalContent)} konten · {formatCount(subject.totalQuestions)} soal
								</span>
							</Item>
						)}
					</SortableList>
				</AdminPageContent>
			) : (
				<ClassesTableContent
					searchQuery={searchQuery}
					activeFilter={activeFilter}
					hasFilters={hasFilters}
					isAdmin={isAdmin}
					items={items}
					isLoading={subjectsQuery.isPending && !subjectsQuery.data}
					isError={subjectsQuery.isLoadingError}
					error={subjectsQuery.error}
					isEmpty={subjectsQuery.data?.items.length === 0}
					onUpdateSearch={updateSearch}
					onRetry={subjectsQuery.refetch}
					onOpenCreate={() => setCreateOpen(true)}
					onEdit={setEditingSubject}
					onDelete={setDeletingSubject}
				/>
			)}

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
	error,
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
	error: Error | null;
	isEmpty: boolean;
	onUpdateSearch: (updates: { q?: string; category?: SubjectCategory }) => void;
	onRetry: () => void;
	onOpenCreate: () => void;
	onEdit: (subject: SubjectListItem) => void;
	onDelete: (subject: SubjectListItem) => void;
}) {
	const resetFilters = () => onUpdateSearch({ q: undefined, category: undefined });

	return (
		<AdminPageContent>
			<SearchInput
				value={searchQuery}
				onChange={(value) => onUpdateSearch({ q: value })}
				placeholder="Cari kelas..."
				onReset={hasFilters ? resetFilters : undefined}
				filters={
					<FilterMenu
						fields={[
							{
								key: "category",
								label: "Kategori",
								value: activeFilter,
								onValueChange: (value) => onUpdateSearch({ category: parseOptionalEnum(SUBJECT_CATEGORIES, value) }),
								options: Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => ({
									value,
									label: <AdminChip>{label}</AdminChip>,
								})),
							},
						]}
					/>
				}
			/>

			<AdminTableRoot>
				<AdminTable className="table-fixed">
					<AdminTableHeader>
						<AdminTableHead>Kelas</AdminTableHead>
						<AdminTableHead className="w-1/5 text-right lg:w-3/25">Konten</AdminTableHead>
						<AdminTableHead className="w-3/20 text-right lg:w-3/25">Soal</AdminTableHead>
						<AdminTableHead className="hidden w-9/50 text-right lg:table-cell">Diperbarui</AdminTableHead>
						<AdminTableActionsHead />
					</AdminTableHeader>
					<AdminTableBody
						isLoading={isLoading}
						isError={isError}
						error={error}
						onRetry={onRetry}
						isEmpty={isEmpty}
						emptyMessage={hasFilters ? "Tidak ada kelas yang cocok dengan filter ini" : "Belum ada kelas"}
						emptyAction={
							hasFilters ? (
								<Button variant="outline" size="xs" onClick={resetFilters}>
									Hapus filter
								</Button>
							) : isAdmin ? (
								<Button size="xs" onClick={onOpenCreate}>
									Tambah kelas
								</Button>
							) : undefined
						}
						columns={5}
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
					subtitle={
						subject.category === "utbk"
							? SUBJECT_CATEGORY_LABELS.utbk
							: gradeLabel(subject.category, subject.gradeLevel)
					}
				/>
			</AdminTableCell>
			<AdminTableCell className="text-right">
				<span className="tabular-nums">{formatCount(subject.totalContent)}</span>
			</AdminTableCell>
			<AdminTableCell className="text-right">
				<span className="tabular-nums">{formatCount(subject.totalQuestions)}</span>
			</AdminTableCell>
			<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
				{formatDateMedium(new Date(subject.updatedAt))}
			</AdminTableCell>
			<AdminTableActionsCell>
				<AdminRowActions label={`Aksi untuk ${subject.name}`}>
					<AdminRowLinkItem
						render={<Link to="/admin/classes/$subjectId" params={{ subjectId: subject.id.toString() }} />}
					>
						Buka kelas
					</AdminRowLinkItem>
					{isAdmin && (
						<>
							<DropdownMenuItem onSelect={onEdit}>
								<PencilSimpleIcon className="size-4" /> Edit kelas
							</DropdownMenuItem>
							<AdminRowDeleteItem onSelect={onDelete}>Hapus kelas</AdminRowDeleteItem>
						</>
					)}
				</AdminRowActions>
			</AdminTableActionsCell>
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
