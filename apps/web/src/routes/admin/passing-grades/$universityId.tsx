import { CalendarBlankIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	AdminBackLink,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminSection,
} from "@/components/admin/admin-page";
import { AdminDeleteConfirm, AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { formatRupiah, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AddProgramDialog } from "./-components/add-program-dialog";
import { EditProgramDialog } from "./-components/edit-program-dialog";
import type { UniversityProgram } from "./-components/edit-program-dialog";
import { EditUniversityDialog } from "./-components/edit-university-dialog";
import { YearlyDataDialog } from "./-components/yearly-data-dialog";

export const Route = createFileRoute("/admin/passing-grades/$universityId")({
	staticData: {
		breadcrumb: "Detail universitas",
		breadcrumbParent: { label: "Passing grade", to: "/admin/passing-grades" },
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { universityId: rawUniversityId } = Route.useParams();
	const universityId = parseRouteParamToNumber(rawUniversityId);
	const queryClient = useQueryClient();
	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [editProgram, setEditProgram] = useState<UniversityProgram | null>(null);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const [yearlyDataProgramId, setYearlyDataProgramId] = useState<number | null>(null);
	const [isYearlyDataDialogOpen, setIsYearlyDataDialogOpen] = useState(false);
	const [unlinkingProgram, setUnlinkingProgram] = useState<{ id: number; name: string } | null>(null);
	const [deletingStudyProgram, setDeletingStudyProgram] = useState<{ id: number; name: string } | null>(null);
	const openEditDialog = (program: UniversityProgram) => {
		setEditProgram(program);
		setIsEditDialogOpen(true);
	};
	const unlinkProgram = useMutation(
		orpc.admin.university.universityPrograms.remove.mutationOptions({
			onSuccess: () => {
				if (unlinkingProgram && university) {
					toast.success(`${unlinkingProgram.name} dilepas dari ${university.name}`);
				}
				void queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setUnlinkingProgram(null);
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const deleteStudyProgram = useMutation(
		orpc.admin.university.studyPrograms.remove.mutationOptions({
			onSuccess: () => {
				if (deletingStudyProgram) {
					toast.success(`${deletingStudyProgram.name} dihapus dari semua universitas`);
				}
				void queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setDeletingStudyProgram(null);
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const {
		data: university,
		isLoading: isUniversityLoading,
		isLoadingError,
		error,
		refetch,
	} = useQuery(
		orpc.admin.university.universities.find.queryOptions({
			input: {
				id: universityId,
			},
		}),
	);

	const programsQuery = useQuery(
		orpc.admin.university.universityPrograms.list.queryOptions({
			input: {
				universityId,
				limit: 500,
			},
		}),
	);

	const [search, setSearch] = useState("");
	const programs = programsQuery.data?.items.filter((program) =>
		program.studyProgram.name.toLowerCase().includes(search.trim().toLowerCase()),
	);

	if (isUniversityLoading) {
		return (
			<AdminPageRoot>
				<AdminPageHeader actions={<Skeleton className="h-8 w-32" />}>
					<div className="space-y-1.5">
						<Skeleton className="h-4 w-28" />
						<Skeleton className="h-7 w-56" />
					</div>
				</AdminPageHeader>
				<AdminPageContent>
					<Skeleton className="h-80 w-full" />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (isLoadingError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackLink to="/admin/passing-grades">Kembali ke passing grade</AdminBackLink>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Universitas gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!university) {
		return (
			<AdminPageRoot>
				<AdminPageContent>
					<Typography>Universitas tidak ditemukan</Typography>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<>
						<EditUniversityDialog universityId={universityId} />
						<AddProgramDialog
							universityId={universityId}
							onSuccess={() => {
								setIsAddDialogOpen(false);
								void queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
							}}
							open={isAddDialogOpen}
							onOpenChange={setIsAddDialogOpen}
						/>
					</>
				}
			>
				<AdminBackLink to="/admin/passing-grades">Kembali ke passing grade</AdminBackLink>
				<Typography variant="title">{university.name}</Typography>
				<Typography variant="body" tone="muted">
					{university.location}
				</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminSection title="Program studi">
					<SearchInput value={search} onChange={setSearch} debounceMs={0} placeholder="Cari program studi..." />
					<AdminTableRoot>
						<AdminTable className="table-fixed">
							<AdminTableHeader>
								<AdminTableHead className="w-17/20 lg:w-auto">Program studi</AdminTableHead>
								<AdminTableHead className="hidden w-28 xl:table-cell">Kategori</AdminTableHead>
								<AdminTableHead className="hidden w-36 text-right lg:table-cell">Skor rata-rata</AdminTableHead>
								<AdminTableHead className="hidden w-32 text-right xl:table-cell">Biaya</AdminTableHead>
								<AdminTableHead className="hidden w-24 text-right lg:table-cell">Kapasitas</AdminTableHead>
								<AdminTableHead className="hidden w-28 lg:table-cell">Akreditasi</AdminTableHead>
								<AdminTableHead className="hidden w-24 lg:table-cell">Status</AdminTableHead>
								<AdminTableActionsHead className="lg:w-16" />
							</AdminTableHeader>
							<AdminTableBody
								isLoading={programsQuery.isPending}
								isError={programsQuery.isLoadingError}
								error={programsQuery.error}
								onRetry={programsQuery.refetch}
								isEmpty={programs?.length === 0}
								emptyMessage={search ? "Tidak ada program studi yang cocok" : "Belum ada program studi yang ditautkan"}
								emptyAction={
									search && (
										<Button variant="outline" size="xs" onClick={() => setSearch("")}>
											Hapus pencarian
										</Button>
									)
								}
								columns={8}
							>
								{programs?.map((prog) => (
									<AdminTableRow key={prog.id}>
										<AdminTableCell className="whitespace-normal">
											<Button
												type="button"
												variant="link"
												size="none"
												onClick={() => openEditDialog(prog)}
												className="text-left whitespace-normal after:absolute after:inset-0 active:scale-none"
											>
												{prog.studyProgram.name}
											</Button>
											<div className="text-muted-foreground text-meta mt-0.5 flex flex-wrap items-center gap-x-2 lg:hidden">
												<span className="tabular-nums">
													Skor {prog.averageScore === null ? "–" : formatScore(prog.averageScore)}
												</span>
												<AdminStatusLabel status={prog.isActive ? "active" : "inactive"} />
											</div>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden xl:table-cell">
											{prog.studyProgram.category ?? "—"}
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="font-semibold tabular-nums">
												{prog.averageScore === null ? "–" : formatScore(prog.averageScore)}
											</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right xl:table-cell">
											<span className="tabular-nums">{prog.tuition ? formatRupiah(prog.tuition) : "—"}</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="tabular-nums">{prog.capacity ?? "—"}</span>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden lg:table-cell">
											{prog.accreditation ?? "—"}
										</AdminTableCell>
										<AdminTableCell className="hidden lg:table-cell">
											<AdminStatusLabel status={prog.isActive ? "active" : "inactive"} />
										</AdminTableCell>
										<AdminTableCell className="relative z-10 text-right">
											<AdminRowActions label={`Aksi program studi ${prog.studyProgram.name}`}>
												<DropdownMenuItem onSelect={() => openEditDialog(prog)}>
													<PencilSimpleIcon className="size-4" /> Edit program studi
												</DropdownMenuItem>
												<DropdownMenuItem
													onSelect={() => {
														setYearlyDataProgramId(prog.id);
														setIsYearlyDataDialogOpen(true);
													}}
												>
													<CalendarBlankIcon className="size-4" /> Data tahunan
												</DropdownMenuItem>
												<AdminRowDeleteItem
													onSelect={() => setUnlinkingProgram({ id: prog.id, name: prog.studyProgram.name })}
												>
													Lepas dari universitas
												</AdminRowDeleteItem>
												<AdminRowDeleteItem
													onSelect={() =>
														setDeletingStudyProgram({ id: prog.studyProgram.id, name: prog.studyProgram.name })
													}
												>
													Hapus dari semua universitas
												</AdminRowDeleteItem>
											</AdminRowActions>
										</AdminTableCell>
									</AdminTableRow>
								))}
							</AdminTableBody>
						</AdminTable>
					</AdminTableRoot>
				</AdminSection>
			</AdminPageContent>

			<EditProgramDialog
				universityProgram={editProgram}
				open={isEditDialogOpen}
				onSuccess={() => queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() })}
				onOpenChange={setIsEditDialogOpen}
			/>

			<YearlyDataDialog
				universityProgramId={yearlyDataProgramId}
				open={isYearlyDataDialogOpen}
				onOpenChange={setIsYearlyDataDialogOpen}
			/>

			<AdminDeleteConfirm
				open={unlinkingProgram !== null}
				onOpenChange={(open) => {
					if (!open) setUnlinkingProgram(null);
				}}
				title={unlinkingProgram ? `Lepas “${unlinkingProgram.name}” dari ${university.name}?` : "Lepas program studi?"}
				description={`Program studi ini dan data passing grade tahunannya akan dihapus dari ${university.name}. Program studi tetap tersimpan di daftar utama untuk universitas lain.`}
				confirmLabel="Lepas program studi"
				onConfirm={async () => {
					if (unlinkingProgram) await unlinkProgram.mutateAsync({ id: unlinkingProgram.id });
				}}
			/>

			<AdminDeleteConfirm
				open={deletingStudyProgram !== null}
				onOpenChange={(open) => {
					if (!open) setDeletingStudyProgram(null);
				}}
				title={deletingStudyProgram ? `Hapus “${deletingStudyProgram.name}” secara permanen?` : "Hapus program studi?"}
				description="Program studi ini akan dihapus dari daftar utama dan dari semua universitas yang menautkannya, beserta seluruh data passing grade tahunannya. Tindakan ini tidak dapat dibatalkan."
				confirmLabel="Hapus program studi"
				onConfirm={async () => {
					if (deletingStudyProgram) await deleteStudyProgram.mutateAsync({ id: deletingStudyProgram.id });
				}}
			/>
		</AdminPageRoot>
	);
}
