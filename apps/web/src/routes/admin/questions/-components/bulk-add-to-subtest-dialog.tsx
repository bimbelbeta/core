import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDone } from "@/components/ui/use-done";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { getRecalculationNote } from "@/routes/admin/tryouts/-utils/recalculation-note";

interface BulkAddToSubtestDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	questionIds: number[];
	onSuccess: () => void;
}

export function BulkAddToSubtestDialog({ open, onOpenChange, questionIds, onSuccess }: BulkAddToSubtestDialogProps) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const [tryoutId, setTryoutId] = useState("");
	const [subtestId, setSubtestId] = useState("");

	const selectedTryoutId = tryoutId ? Number(tryoutId) : undefined;
	const selectedSubtestId = subtestId ? Number(subtestId) : undefined;

	const tryoutsQuery = useQuery(
		orpc.admin.tryout.list.queryOptions({
			input: { limit: 100 },
			enabled: open,
		}),
	);

	const tryoutDetailQuery = useQuery(
		orpc.admin.tryout.find.queryOptions({
			input: { id: selectedTryoutId ?? 0 },
			enabled: open && selectedTryoutId !== undefined,
		}),
	);

	const bulkAddMutation = useMutation(
		orpc.admin.tryout.questionsBulk.bulkAddQuestionsToSubtest.mutationOptions({
			onSuccess: async (result) => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.key() });
				await showDone(`${result.addedCount} soal ditambahkan ke subtest`);
				onSuccess();
				handleOpenChange(false);
			},
		}),
	);

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) {
			setTryoutId("");
			setSubtestId("");
			bulkAddMutation.reset();
		}
		onOpenChange(nextOpen);
	};

	const handleTryoutChange = (nextTryoutId: string) => {
		setTryoutId(nextTryoutId);
		setSubtestId("");
		bulkAddMutation.reset();
	};

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (selectedSubtestId === undefined || questionIds.length === 0) return;
		bulkAddMutation.mutate({ subtestId: selectedSubtestId, questionIds });
	};

	const tryouts = tryoutsQuery.data?.items ?? [];
	const subtests = tryoutDetailQuery.data?.subtests ?? [];
	const recalculationNote = getRecalculationNote(tryoutDetailQuery.data?.tryout.status);
	const hasSubtests = selectedTryoutId !== undefined && !tryoutDetailQuery.isPending && subtests.length > 0;
	const canSubmit = selectedSubtestId !== undefined && questionIds.length > 0 && !isDone;
	const formError = bulkAddMutation.error ?? tryoutsQuery.error ?? tryoutDetailQuery.error;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent size="sm">
				<DialogHeader>
					<DialogTitle>Tambahkan ke subtest</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="flex min-h-0 flex-auto flex-col">
					<DialogBody>
						<DialogDescription>
							Menambahkan <span className="font-medium tabular-nums">{formatCount(questionIds.length)}</span> soal
							terpilih ke subtest tujuan. Soal yang sudah ada di subtest akan dilewati.
						</DialogDescription>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="bulk-add-tryout">Tryout</Label>
							<Select
								value={tryoutId || null}
								onValueChange={handleTryoutChange}
								disabled={tryoutsQuery.isPending || bulkAddMutation.isPending}
							>
								<SelectTrigger id="bulk-add-tryout" className="w-full">
									<SelectValue placeholder={tryoutsQuery.isPending ? "Memuat tryout..." : "Pilih tryout"} />
								</SelectTrigger>
								<SelectContent search={{ placeholder: "Cari tryout...", empty: "Tidak ada tryout ditemukan" }}>
									{tryouts.map((tryout) => (
										<SelectItem
											key={tryout.id}
											value={tryout.id.toString()}
											description={`${SUBJECT_CATEGORY_LABELS[tryout.category]} · ${formatCount(tryout.subtestCount)} subtest`}
										>
											{tryout.title}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							{tryoutsQuery.data?.pageInfo.hasNextPage && (
								<p className="text-muted-foreground text-meta">Menampilkan 100 tryout terbaru.</p>
							)}
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="bulk-add-subtest">Subtest</Label>
							<Select
								value={subtestId || null}
								onValueChange={(nextSubtestId) => {
									setSubtestId(nextSubtestId);
									bulkAddMutation.reset();
								}}
								disabled={!hasSubtests || bulkAddMutation.isPending}
							>
								<SelectTrigger id="bulk-add-subtest" className="w-full">
									<SelectValue
										placeholder={
											selectedTryoutId === undefined
												? "Pilih tryout terlebih dulu"
												: tryoutDetailQuery.isPending
													? "Memuat subtest..."
													: subtests.length === 0
														? "Tryout belum memiliki subtest"
														: "Pilih subtest"
										}
									/>
								</SelectTrigger>
								<SelectContent>
									{subtests.map((subtest) => (
										<SelectItem
											key={subtest.id}
											value={subtest.id.toString()}
											description={`${formatCount(subtest.questionCount)} soal`}
										>
											{subtest.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{recalculationNote && <p className="text-muted-foreground text-meta">{recalculationNote}</p>}
					</DialogBody>
					<DialogFooter>
						<ActionError error={formError} />
						<DialogClose render={<Button type="button" variant="outline" size="xs" />}>Batal</DialogClose>
						<Button type="submit" size="xs" disabled={!canSubmit} isPending={bulkAddMutation.isPending} isDone={isDone}>
							Tambahkan ke subtest
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
