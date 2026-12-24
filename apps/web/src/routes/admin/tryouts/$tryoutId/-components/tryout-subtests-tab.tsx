import { ClockIcon, FileTextIcon, TrashIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { Link, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { AdminSection } from "@/components/admin/admin-page";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { getErrorMessage } from "@/lib/error-message";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { AddSubtestDialog } from "./add-subtest-dialog";
import { SubtestDetailPanel } from "./subtest-detail-panel";

interface TryoutSubtestsTabProps {
	tryoutId: number;
	subtests: {
		id: number;
		tryoutId: number;
		name: string;
		description: string | null;
		duration: number;
		questionOrder: string;
		order: number;
		questionCount: number;
	}[];
	isLoading: boolean;
	onUpdate: () => void;
}

export function TryoutSubtestsTab({ tryoutId, subtests, isLoading, onUpdate }: TryoutSubtestsTabProps) {
	const { subtest: selectedSubtestId } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState<number | null>(null);

	const deleteMutation = useMutation(
		orpc.admin.tryout.subtest.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Subtest berhasil dihapus");
				setDeleteDialogOpen(null);
				onUpdate();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const totalDuration = subtests.reduce((acc, subtest) => acc + subtest.duration, 0);
	const selectedSubtest = subtests.find((subtest) => subtest.id === selectedSubtestId);

	if (selectedSubtest) {
		return (
			<SubtestDetailPanel key={selectedSubtest.id} tryoutId={tryoutId} subtest={selectedSubtest} onUpdate={onUpdate} />
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<AdminSection title="Daftar subtest">
				{subtests.length > 0 && (
					<div className="text-muted-foreground text-meta flex items-center gap-1.5">
						<ClockIcon className="size-3.5" />
						<span>Total durasi: {totalDuration} menit</span>
					</div>
				)}

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="w-17/20 sm:w-auto">Nama subtest</AdminTableHead>
							<AdminTableHead className="hidden w-24 text-right sm:table-cell">Soal</AdminTableHead>
							<AdminTableHead className="hidden w-32 text-right sm:table-cell">Durasi (menit)</AdminTableHead>
							<AdminTableHead className="hidden w-32 sm:table-cell">Urutan soal</AdminTableHead>
							<AdminTableHead className="w-3/20 text-right sm:w-16">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							columns={5}
							isLoading={isLoading}
							isEmpty={subtests.length === 0}
							emptyIcon={<FileTextIcon />}
							emptyMessage="Belum ada subtest"
							emptyDescription="Tambahkan subtest untuk mulai mengisi soal dan mengatur durasi pengerjaan."
							emptyAction={
								<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
									Buat subtest pertama
								</Button>
							}
						>
							{subtests.map((subtest) => (
								<AdminTableRow key={subtest.id} className="group">
									<AdminTableCell>
										<TableRowStack
											title={
												<Link
													to="/admin/tryouts/$tryoutId"
													params={{ tryoutId: tryoutId.toString() }}
													search={{ tab: "subtests", subtest: subtest.id }}
													className={tableRowLinkClass}
												>
													{subtest.name}
												</Link>
											}
											subtitle={
												<>
													<span className="shrink-0 sm:hidden">
														{formatCount(subtest.questionCount)} soal · {subtest.duration} menit
													</span>
													{subtest.description && <span className="truncate max-sm:hidden">{subtest.description}</span>}
												</>
											}
										/>
									</AdminTableCell>
									<AdminTableCell variant="muted" className="hidden text-right sm:table-cell">
										{formatCount(subtest.questionCount)}
									</AdminTableCell>
									<AdminTableCell variant="muted" className="hidden text-right sm:table-cell">
										{subtest.duration}
									</AdminTableCell>
									<AdminTableCell className="hidden sm:table-cell">
										<Badge variant="outline">{subtest.questionOrder === "random" ? "Acak" : "Berurutan"}</Badge>
									</AdminTableCell>
									<AdminTableCell className="relative z-10 text-right">
										<AdminDeleteConfirm
											open={deleteDialogOpen === subtest.id}
											onOpenChange={(open) => setDeleteDialogOpen(open ? subtest.id : null)}
											trigger={
												<Button variant="ghost-destructive" size="icon-xs" aria-label={`Hapus subtest ${subtest.name}`}>
													<TrashIcon className="size-4" />
												</Button>
											}
											title={`Hapus “${subtest.name}”?`}
											description="Soalnya tetap tersimpan di bank soal, tetapi jawaban dan nilai siswa untuk subtest ini ikut terhapus."
											onConfirm={async () => {
												await deleteMutation.mutateAsync({ id: subtest.id });
											}}
										/>
									</AdminTableCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>

				{subtests.length > 0 && (
					<div className="flex items-center justify-end gap-1">
						<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
							Tambah subtest
						</Button>
					</div>
				)}
			</AdminSection>

			<AddSubtestDialog
				open={isAddDialogOpen}
				onOpenChange={setIsAddDialogOpen}
				onSuccess={onUpdate}
				tryoutId={tryoutId}
			/>
		</div>
	);
}
