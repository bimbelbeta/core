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
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { formatRupiah, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AddProgramDialog } from "./-components/add-program-dialog";
import { EditProgramDialog } from "./-components/edit-program-dialog";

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
	type ProgramData = {
		id: number;
		studyProgram: {
			id: number;
			name: string;
			category: string | null;
		};
		tuition: number | null;
		capacity: number | null;
		accreditation: string | null;
		averageScore: number | null;
		isActive: boolean;
	};
	const [editProgram, setEditProgram] = useState<ProgramData | null>(null);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const [deleteProgramId, setDeleteProgramId] = useState<number | null>(null);
	const deleteProgram = useMutation(
		orpc.admin.university.universityPrograms.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Program studi berhasil dihapus");
				void queryClient.invalidateQueries({
					queryKey: orpc.admin.university.universityPrograms.list.queryKey({ input: { universityId } }),
				});
				setDeleteProgramId(null);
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
				limit: 100,
			},
		}),
	);

	const programs = programsQuery.data;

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
					<AddProgramDialog
						universityId={universityId}
						onSuccess={() => {
							setIsAddDialogOpen(false);
							void queryClient.invalidateQueries({
								queryKey: orpc.admin.university.universityPrograms.list.queryKey({
									input: {
										universityId,
									},
								}),
							});
						}}
						open={isAddDialogOpen}
						onOpenChange={setIsAddDialogOpen}
					/>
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
					<AdminTableRoot>
						<AdminTable className="table-fixed">
							<AdminTableHeader>
								<AdminTableHead className="w-17/20 sm:w-auto">Program studi</AdminTableHead>
								<AdminTableHead className="hidden w-28 lg:table-cell">Kategori</AdminTableHead>
								<AdminTableHead className="hidden w-36 text-right sm:table-cell">Skor rata-rata</AdminTableHead>
								<AdminTableHead className="hidden w-32 text-right lg:table-cell">Biaya</AdminTableHead>
								<AdminTableHead className="hidden w-24 text-right lg:table-cell">Kapasitas</AdminTableHead>
								<AdminTableHead className="hidden w-28 md:table-cell">Akreditasi</AdminTableHead>
								<AdminTableHead className="hidden w-24 sm:table-cell">Status</AdminTableHead>
								<AdminTableHead className="w-3/20 text-right sm:w-16">
									<span className="sr-only">Aksi</span>
								</AdminTableHead>
							</AdminTableHeader>
							<AdminTableBody
								isLoading={programsQuery.isPending}
								isError={programsQuery.isLoadingError}
								error={programsQuery.error}
								onRetry={programsQuery.refetch}
								isEmpty={programs?.items.length === 0}
								emptyMessage="Belum ada program studi yang ditautkan."
								columns={8}
							>
								{programs?.items.map((prog) => (
									<AdminTableRow key={prog.id}>
										<AdminTableCell className="whitespace-normal">
											<Button
												type="button"
												variant="link"
												size="none"
												onClick={() => {
													setEditProgram(prog);
													setIsEditDialogOpen(true);
												}}
												className="text-left whitespace-normal after:absolute after:inset-0 active:scale-none"
											>
												{prog.studyProgram.name}
											</Button>
											<div className="text-muted-foreground text-meta mt-0.5 flex flex-wrap items-center gap-x-2 sm:hidden">
												<span className="tabular-nums">
													Skor {prog.averageScore === null ? "–" : formatScore(prog.averageScore)}
												</span>
												<AdminStatusLabel status={prog.isActive ? "active" : "inactive"} />
											</div>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden lg:table-cell">
											{prog.studyProgram.category ?? "—"}
										</AdminTableCell>
										<AdminTableCell className="hidden text-right sm:table-cell">
											<span className="font-semibold tabular-nums">
												{prog.averageScore === null ? "–" : formatScore(prog.averageScore)}
											</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="tabular-nums">{prog.tuition ? formatRupiah(prog.tuition) : "—"}</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="tabular-nums">{prog.capacity ?? "—"}</span>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden md:table-cell">
											{prog.accreditation ?? "—"}
										</AdminTableCell>
										<AdminTableCell className="hidden sm:table-cell">
											<AdminStatusLabel status={prog.isActive ? "active" : "inactive"} />
										</AdminTableCell>
										<AdminTableCell className="relative z-10 text-right">
											<AdminRowActions label={`Aksi program studi ${prog.studyProgram.name}`}>
												<AdminRowDeleteItem onSelect={() => setDeleteProgramId(prog.id)}>Hapus</AdminRowDeleteItem>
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
				onSuccess={() => {
					void queryClient.invalidateQueries({
						queryKey: orpc.admin.university.universityPrograms.list.queryKey({
							input: {
								universityId,
							},
						}),
					});
					setIsEditDialogOpen(false);
				}}
				onOpenChange={setIsEditDialogOpen}
			/>

			<AdminDeleteConfirm
				open={deleteProgramId !== null}
				onOpenChange={(open) => {
					if (!open) setDeleteProgramId(null);
				}}
				title="Hapus program studi?"
				description="Program studi ini akan dihapus dari universitas. Kamu tidak dapat membatalkan tindakan ini."
				onConfirm={async () => {
					if (deleteProgramId !== null) await deleteProgram.mutateAsync({ id: deleteProgramId });
				}}
			/>
		</AdminPageRoot>
	);
}
