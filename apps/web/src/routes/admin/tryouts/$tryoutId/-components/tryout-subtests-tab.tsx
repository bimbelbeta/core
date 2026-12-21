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
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";

import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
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
	onUpdate: () => void;
}

export function TryoutSubtestsTab({ tryoutId, subtests, onUpdate }: TryoutSubtestsTabProps) {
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
				toast.error(err.message);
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
			<AdminSection
				title="Daftar subtest"
				description={
					subtests.length === 0
						? "Belum ada subtest. Tambahkan subtest untuk mulai membuat soal."
						: `Kelola ${subtests.length} subtest dalam tryout ini.`
				}
			>
				{subtests.length > 0 && (
					<div className="text-muted-foreground text-meta flex items-center gap-1.5">
						<ClockIcon className="size-3.5" />
						<span>Total durasi: {totalDuration} menit</span>
					</div>
				)}

				{subtests.length === 0 ? (
					<AdminTableRoot>
						<Empty className="min-h-48">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<FileTextIcon />
								</EmptyMedia>
								<EmptyTitle>Belum ada subtest</EmptyTitle>
								<EmptyDescription>
									Tambahkan subtest untuk mulai mengisi soal dan mengatur durasi pengerjaan.
								</EmptyDescription>
							</EmptyHeader>
							<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
								Buat subtest pertama
							</Button>
						</Empty>
					</AdminTableRoot>
				) : (
					<AdminTableRoot>
						<AdminTable>
							<AdminTableHeader>
								<AdminTableHead>Nama subtest</AdminTableHead>
								<AdminTableHead className="w-24 text-right">Soal</AdminTableHead>
								<AdminTableHead className="w-28 text-right">Durasi (menit)</AdminTableHead>
								<AdminTableHead className="hidden w-32 sm:table-cell">Urutan soal</AdminTableHead>
								<AdminTableHead className="w-16 text-right">
									<span className="sr-only">Aksi</span>
								</AdminTableHead>
							</AdminTableHeader>
							<AdminTableBody columns={5}>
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
												subtitle={subtest.description && <span className="truncate">{subtest.description}</span>}
											/>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="text-right">
											{formatCount(subtest.questionCount)}
										</AdminTableCell>
										<AdminTableCell variant="muted" className="text-right">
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
													<Button
														variant="ghost-destructive"
														size="icon-xs"
														aria-label={`Hapus subtest ${subtest.name}`}
													>
														<TrashIcon className="size-4" />
													</Button>
												}
												title={`Hapus “${subtest.name}”?`}
												description="Semua soal di dalam subtest ini ikut terhapus. Kamu tidak dapat membatalkan tindakan ini."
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
				)}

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
