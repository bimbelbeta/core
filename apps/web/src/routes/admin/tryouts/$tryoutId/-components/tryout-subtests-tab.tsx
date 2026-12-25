import { ClockIcon, FileTextIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { Link, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { AdminSection } from "@/components/admin/admin-page";
import { AdminDeleteConfirm, AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { useReorderSubtests } from "../../-hooks/use-reorder-subtests";
import { SubtestDetailPanel } from "./subtest-detail-panel";
import { SubtestFormDialog } from "./subtest-form-dialog";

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

type Subtest = TryoutSubtestsTabProps["subtests"][number];

function SubtestNumber({ index }: { index: number }) {
	return (
		<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">{index + 1}</span>
	);
}

export function TryoutSubtestsTab({ tryoutId, subtests, isLoading, onUpdate }: TryoutSubtestsTabProps) {
	const { subtest: selectedSubtestId } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [editingSubtestId, setEditingSubtestId] = useState<number | null>(null);
	const [deletingSubtest, setDeletingSubtest] = useState<Subtest | null>(null);
	const reorderMutation = useReorderSubtests(tryoutId);

	const deleteMutation = useMutation(
		orpc.admin.tryout.subtest.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Subtest berhasil dihapus");
				setDeletingSubtest(null);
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

				{isLoading ? (
					<div className="flex flex-col gap-2" aria-hidden>
						{Array.from({ length: 3 }).map((_, i) => (
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							<Item key={i.toString()} variant="outline" size="sm">
								<span className="bg-muted size-8 shrink-0 rounded-sm border" />
								<SubtestNumber index={i} />
								<ItemContent className="min-w-0">
									<Skeleton className="h-4 w-48 max-w-full" />
									<Skeleton className="h-3 w-32" />
								</ItemContent>
							</Item>
						))}
					</div>
				) : subtests.length === 0 ? (
					<Card variant="flush">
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
					</Card>
				) : (
					<SortableList
						items={subtests}
						getKey={(subtest) => subtest.id.toString()}
						getLabel={(subtest) => subtest.name}
						onReorder={(items) => reorderMutation.mutate({ tryoutId, subtestIds: items.map((item) => item.id) })}
					>
						{(subtest, index) => (
							<Item variant="outline" size="sm">
								<SortableHandle variant="boxed" />
								<SubtestNumber index={index} />
								<ItemContent className="min-w-0">
									<TableRowStack
										title={
											<Link
												to="/admin/tryouts/$tryoutId"
												params={{ tryoutId: tryoutId.toString() }}
												search={{ tab: "subtests", subtest: subtest.id }}
												className="line-clamp-2 hover:underline"
											>
												{subtest.name}
											</Link>
										}
										subtitle={`${formatCount(subtest.questionCount)} soal · ${subtest.duration} menit · ${subtest.questionOrder === "random" ? "Soal acak" : "Soal berurutan"}`}
									/>
								</ItemContent>
								<ItemActions>
									<AdminRowActions label={`Aksi untuk ${subtest.name}`}>
										<DropdownMenuItem onSelect={() => setEditingSubtestId(subtest.id)}>
											<PencilSimpleIcon className="size-4" /> Edit subtest
										</DropdownMenuItem>
										<AdminRowDeleteItem onSelect={() => setDeletingSubtest(subtest)}>Hapus subtest</AdminRowDeleteItem>
									</AdminRowActions>
								</ItemActions>
							</Item>
						)}
					</SortableList>
				)}

				{subtests.length > 0 && (
					<div className="flex items-center justify-end gap-1">
						<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
							Tambah subtest
						</Button>
					</div>
				)}
			</AdminSection>

			<SubtestFormDialog
				open={isAddDialogOpen}
				onOpenChange={setIsAddDialogOpen}
				onSuccess={onUpdate}
				tryoutId={tryoutId}
			/>
			{editingSubtestId !== null && (
				<SubtestFormDialog
					open
					onOpenChange={(open) => !open && setEditingSubtestId(null)}
					onSuccess={onUpdate}
					tryoutId={tryoutId}
					subtestId={editingSubtestId}
				/>
			)}
			{deletingSubtest && (
				<AdminDeleteConfirm
					open
					onOpenChange={(open) => !open && setDeletingSubtest(null)}
					title={`Hapus “${deletingSubtest.name}”?`}
					description="Soalnya tetap tersimpan di bank soal, tetapi jawaban dan nilai siswa untuk subtest ini ikut terhapus."
					onConfirm={async () => {
						await deleteMutation.mutateAsync({ id: deletingSubtest.id });
					}}
				/>
			)}
			<AlertDialog open={reorderMutation.isError} onOpenChange={(open) => !open && reorderMutation.reset()}>
				<AlertDialogContent className="text-left">
					<AlertDialogHeader>
						<AlertDialogTitle>Urutan subtest belum diubah</AlertDialogTitle>
					</AlertDialogHeader>
					<AlertDialogBody>
						<AlertDialogDescription>
							{reorderMutation.error && getErrorMessage(reorderMutation.error)}
						</AlertDialogDescription>
					</AlertDialogBody>
					<AlertDialogFooter>
						<AlertDialogCancel size="xs">Tutup</AlertDialogCancel>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
