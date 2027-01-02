import { CalendarBlankIcon, LinkBreakIcon, PencilSimpleIcon } from "@phosphor-icons/react";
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
	AdminTableActionsCell,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatRupiah, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AddProgramDialog } from "./-components/add-program-dialog";
import { DeleteStudyProgramConfirm } from "./-components/delete-study-program-confirm";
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

type UniversityDialogState =
	| { kind: "addProgram" }
	| { kind: "editProgram"; program: UniversityProgram }
	| { kind: "editYearlyData"; programId: number }
	| { kind: "unlinkProgram"; program: { id: number; name: string } }
	| { kind: "deleteStudyProgram"; program: { id: number; name: string } };

function RouteComponent() {
	const { universityId: rawUniversityId } = Route.useParams();
	const universityId = parseRouteParamToNumber(rawUniversityId);
	const queryClient = useQueryClient();
	const [activeDialog, setActiveDialog] = useState<UniversityDialogState | null>(null);
	const unlinkingProgram = activeDialog?.kind === "unlinkProgram" ? activeDialog.program : null;
	const closeDialog = (isOpen: boolean) => {
		if (!isOpen) setActiveDialog(null);
	};
	const unlinkProgram = useMutation(
		orpc.admin.university.universityPrograms.remove.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setActiveDialog((currentDialog) => (currentDialog?.kind === "unlinkProgram" ? null : currentDialog));
			},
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
							onSuccess={() => setActiveDialog(null)}
							open={activeDialog?.kind === "addProgram"}
							onOpenChange={(isOpen) => setActiveDialog(isOpen ? { kind: "addProgram" } : null)}
						/>
					</>
				}
			>
				<AdminBackLink to="/admin/passing-grades">Kembali ke passing grade</AdminBackLink>
				<div className="flex min-w-0 items-center gap-3">
					<UniversityLogo logo={university.logo} className="size-12 shrink-0" />
					<div className="flex min-w-0 flex-col gap-1">
						<Typography variant="page" className="wrap-anywhere">
							{university.name}
						</Typography>
						<Typography variant="body" tone="muted" className="wrap-anywhere">
							{university.location}
						</Typography>
					</div>
				</div>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminSection title="Program studi">
					<SearchInput
						value={search}
						onChange={setSearch}
						debounceMs={0}
						placeholder="Cari program studi..."
						onReset={search ? () => setSearch("") : undefined}
					/>
					<AdminTableRoot>
						<AdminTable className="table-fixed">
							<AdminTableHeader>
								<AdminTableHead>Program studi</AdminTableHead>
								<AdminTableHead className="hidden w-28 xl:table-cell">Kategori</AdminTableHead>
								<AdminTableHead className="hidden w-36 text-right lg:table-cell">Skor rata-rata</AdminTableHead>
								<AdminTableHead className="hidden w-32 text-right xl:table-cell">Biaya</AdminTableHead>
								<AdminTableHead className="hidden w-24 text-right lg:table-cell">Kapasitas</AdminTableHead>
								<AdminTableHead className="hidden w-28 lg:table-cell">Akreditasi</AdminTableHead>
								<AdminTableHead className="hidden w-24 lg:table-cell">Status</AdminTableHead>
								<AdminTableActionsHead />
							</AdminTableHeader>
							<AdminTableBody
								isLoading={programsQuery.isPending}
								isError={programsQuery.isLoadingError}
								error={programsQuery.error}
								onRetry={programsQuery.refetch}
								isEmpty={programs?.length === 0}
								emptyMessage={search ? "Tidak ada program studi yang cocok" : "Belum ada program studi yang ditautkan"}
								emptyAction={
									search ? (
										<Button variant="outline" size="xs" onClick={() => setSearch("")}>
											Hapus pencarian
										</Button>
									) : (
										<Button size="xs" onClick={() => setActiveDialog({ kind: "addProgram" })}>
											Tambah program studi
										</Button>
									)
								}
								columns={8}
							>
								{programs?.map((prog) => (
									<AdminTableRow key={prog.id}>
										<AdminTableCell className="wrap-anywhere whitespace-normal">
											<Button
												type="button"
												variant="link"
												size="none"
												onClick={() => setActiveDialog({ kind: "editProgram", program: prog })}
												className="max-w-full text-left wrap-anywhere whitespace-normal after:absolute after:inset-0 active:scale-none"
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
										<AdminTableActionsCell>
											<AdminRowActions label={`Aksi program studi ${prog.studyProgram.name}`}>
												<DropdownMenuItem onSelect={() => setActiveDialog({ kind: "editProgram", program: prog })}>
													<PencilSimpleIcon className="size-4" /> Edit program studi
												</DropdownMenuItem>
												<DropdownMenuItem
													onSelect={() => setActiveDialog({ kind: "editYearlyData", programId: prog.id })}
												>
													<CalendarBlankIcon className="size-4" /> Kelola data tahunan
												</DropdownMenuItem>
												<DropdownMenuItem
													variant="destructive"
													onSelect={() =>
														setActiveDialog({
															kind: "unlinkProgram",
															program: { id: prog.id, name: prog.studyProgram.name },
														})
													}
												>
													<LinkBreakIcon className="size-4" /> Lepas dari universitas
												</DropdownMenuItem>
												<AdminRowDeleteItem
													onSelect={() =>
														setActiveDialog({
															kind: "deleteStudyProgram",
															program: { id: prog.studyProgram.id, name: prog.studyProgram.name },
														})
													}
												>
													Hapus dari semua universitas
												</AdminRowDeleteItem>
											</AdminRowActions>
										</AdminTableActionsCell>
									</AdminTableRow>
								))}
							</AdminTableBody>
						</AdminTable>
					</AdminTableRoot>
				</AdminSection>
			</AdminPageContent>

			<EditProgramDialog
				universityProgram={activeDialog?.kind === "editProgram" ? activeDialog.program : null}
				open={activeDialog?.kind === "editProgram"}
				onSuccess={() => queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() })}
				onOpenChange={closeDialog}
			/>

			<YearlyDataDialog
				universityProgramId={activeDialog?.kind === "editYearlyData" ? activeDialog.programId : null}
				open={activeDialog?.kind === "editYearlyData"}
				onOpenChange={closeDialog}
			/>

			<AdminDeleteConfirm
				open={unlinkingProgram !== null}
				onOpenChange={closeDialog}
				title={unlinkingProgram ? `Lepas “${unlinkingProgram.name}” dari ${university.name}?` : "Lepas program studi?"}
				description={`Program studi ini dan data passing grade tahunannya akan dihapus dari ${university.name}. Program studi tetap tersimpan di daftar utama untuk universitas lain.`}
				confirmLabel="Lepas program studi"
				onConfirm={async () => {
					if (unlinkingProgram) await unlinkProgram.mutateAsync({ id: unlinkingProgram.id });
				}}
			/>

			<DeleteStudyProgramConfirm
				program={activeDialog?.kind === "deleteStudyProgram" ? activeDialog.program : null}
				onClose={() => setActiveDialog(null)}
			/>
		</AdminPageRoot>
	);
}
