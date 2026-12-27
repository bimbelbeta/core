import { ArrowCounterClockwiseIcon, ArrowRightIcon, ClipboardTextIcon, FloppyDiskIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminSection } from "@/components/admin/admin-page";
import { UnsavedChangesGuard } from "@/components/shared/unsaved-changes-dialog";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { isValidScore, MAX_SCORE } from "../-utils/is-valid-score";
import { PasteScoresDialog } from "./paste-scores-dialog";

interface ScoringMapEditorProps {
	subtestId: number;
	questionCount: number;
	initialScoringMap: Record<string, number> | null | undefined;
	onSaveSuccess: () => Promise<void>;
}

export function ScoringMapEditor({
	subtestId,
	questionCount,
	initialScoringMap,
	onSaveSuccess,
}: ScoringMapEditorProps) {
	const [scoreError, setScoreError] = useState<string>();
	const [scores, setScores] = useState<Record<string, string>>(() =>
		Object.fromEntries(Object.entries(initialScoringMap ?? {}).map(([key, score]) => [key, String(score)])),
	);
	const [isPasteDialogOpen, setIsPasteDialogOpen] = useState(false);

	const updateMutation = useMutation(
		orpc.admin.tryout.subtest.update.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: onSaveSuccess,
		}),
	);

	const scoreKeys = Array.from({ length: questionCount }, (_, i) => String(i + 1));
	const hasChanges = () =>
		scoreKeys.some((key) => (scores[key]?.trim() ?? "") !== (initialScoringMap?.[key]?.toString() ?? ""));

	const linearScore = (correctCount: number) => Math.round((correctCount / questionCount) * MAX_SCORE);

	const effectiveScore = (key: string) => {
		const value = scores[key]?.trim();
		return value ? Number(value) : linearScore(Number(key));
	};

	const handleScoreChange = (key: string, value: string) => {
		setScores((prev) => ({ ...prev, [key]: value }));
		setScoreError(undefined);
	};

	const handlePasteScores = (pastedScores: string[]) => {
		const newScores: Record<string, string> = {};
		for (let i = 1; i <= questionCount; i++) {
			const key = String(i);
			newScores[key] = pastedScores[i - 1] ?? "";
		}
		setScores(newScores);
		setScoreError(undefined);
		setIsPasteDialogOpen(false);
	};

	const handleSave = () => {
		const scoringMap: Record<string, number> = {};
		const invalidKeys: string[] = [];

		for (const key of scoreKeys) {
			const value = scores[key] ?? "";
			const trimmed = value.trim();
			if (trimmed === "") continue;

			if (!isValidScore(trimmed)) {
				invalidKeys.push(key);
				continue;
			}

			scoringMap[key] = Number(trimmed);
		}

		if (invalidKeys.length > 0) {
			setScoreError(`Skor untuk benar ${invalidKeys.join(", ")} harus antara 0 dan ${MAX_SCORE}.`);
			return;
		}

		const descendingKeys: string[] = [];
		for (let i = 2; i <= questionCount; i++) {
			if (effectiveScore(String(i)) < effectiveScore(String(i - 1))) {
				descendingKeys.push(String(i));
			}
		}

		if (descendingKeys.length > 0) {
			setScoreError(`Skor harus naik: benar ${descendingKeys.join(", ")} lebih kecil dari sebelumnya.`);
			return;
		}

		updateMutation.mutate({
			id: subtestId,
			scoringMap: Object.keys(scoringMap).length > 0 ? scoringMap : null,
		});
	};

	const handleClear = () => {
		const empty: Record<string, string> = {};
		for (let i = 1; i <= questionCount; i++) {
			empty[String(i)] = "";
		}
		setScores(empty);
		setScoreError(undefined);
	};

	const hasAnyScore = scoreKeys.some((key) => scores[key]?.trim());

	if (questionCount === 0) {
		return (
			<AdminSection
				title="Skoring manual"
				description="Tambahkan soal ke subtest terlebih dahulu sebelum mengatur scoring map."
			/>
		);
	}

	return (
		<AdminSection
			title="Skoring manual"
			description="Atur skor untuk tiap jumlah jawaban benar. Kosongkan untuk memakai rumus linear (benar/total × 1000)."
		>
			<UnsavedChangesGuard
				hasChanges={hasChanges}
				isLeaving={(next) => !("subtest" in next.search && next.search.subtest === subtestId)}
			/>
			<div className="flex w-full max-w-220 flex-col gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="text-muted-foreground text-meta flex items-center gap-1.5">
						<span>Jumlah benar</span>
						<ArrowRightIcon className="size-3" />
						<span>Skor</span>
					</div>
					<Button type="button" variant="outline" size="xs" onClick={() => setIsPasteDialogOpen(true)}>
						<ClipboardTextIcon className="size-3.5" />
						Tempel skor
					</Button>
				</div>

				<div className="grid-cols-auto-fit-24 grid gap-2 tabular-nums">
					{scoreKeys.map((key) => {
						const num = Number(key);
						return (
							<InputGroup key={key} className="h-8">
								<InputGroupAddon>{num}</InputGroupAddon>
								<InputGroupInput
									type="number"
									min="0"
									max={MAX_SCORE}
									value={scores[key] ?? ""}
									onChange={(event) => handleScoreChange(key, event.target.value)}
									placeholder={String(linearScore(num))}
									aria-label={`Skor untuk ${num} jawaban benar`}
									className="h-8"
								/>
							</InputGroup>
						);
					})}
				</div>

				<div className="flex items-center justify-end gap-1">
					<ActionError error={scoreError} className="mr-auto" />
					{hasAnyScore && (
						<Button type="button" variant="ghost" size="xs" onClick={handleClear}>
							<ArrowCounterClockwiseIcon className="size-3.5" />
							Kembalikan ke linear
						</Button>
					)}
					<Button
						isPending={updateMutation.isPending}
						type="button"
						size="xs"
						onClick={handleSave}
						disabled={updateMutation.isPending}
					>
						<FloppyDiskIcon className="size-3.5" />
						Simpan skoring
					</Button>
				</div>
			</div>

			<PasteScoresDialog
				open={isPasteDialogOpen}
				onOpenChange={setIsPasteDialogOpen}
				expectedCount={questionCount}
				onPaste={handlePasteScores}
			/>
		</AdminSection>
	);
}
