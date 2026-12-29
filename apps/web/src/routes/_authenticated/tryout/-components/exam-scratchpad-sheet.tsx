import {
	ArrowClockwiseIcon,
	ArrowCounterClockwiseIcon,
	CopyIcon,
	EraserIcon,
	PencilSimpleIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { readScratchpad, writeScratchpad } from "../-hooks/use-scratchpad-storage";
import type { ScratchpadInk, ScratchpadStroke, ScratchpadTool } from "../-hooks/use-scratchpad-storage";
import { ExamScratchpadCanvas } from "./exam-scratchpad-canvas";

const MAX_HISTORY_STEPS = 40;

const INK_OPTIONS: { value: ScratchpadInk; label: string; swatchClass: string }[] = [
	{ value: "neutral", label: "Tinta netral", swatchClass: "bg-neutral-1000" },
	{ value: "primary", label: "Tinta biru", swatchClass: "bg-primary" },
	{ value: "danger", label: "Tinta merah", swatchClass: "bg-destructive" },
];

type ScratchpadTab = "canvas" | "notes";

function ScratchpadWorkspace({ attemptId, subtestId }: { attemptId: number; subtestId: number }) {
	const [initial] = useState(() => readScratchpad(attemptId, subtestId));
	const [strokes, setStrokes] = useState<ScratchpadStroke[]>(initial.strokes);
	const [past, setPast] = useState<ScratchpadStroke[][]>([]);
	const [future, setFuture] = useState<ScratchpadStroke[][]>([]);
	const [notes, setNotes] = useState(initial.notes);
	const [tool, setTool] = useState<ScratchpadTool>("pen");
	const [ink, setInk] = useState<ScratchpadInk>("neutral");
	const [activeTab, setActiveTab] = useState<ScratchpadTab>("canvas");
	const [storageWarning, setStorageWarning] = useState<string | null>(null);
	const [copyError, setCopyError] = useState<string | null>(null);
	const [isCopied, showCopied] = useDone();

	const persist = (nextStrokes: ScratchpadStroke[], nextNotes: string) => {
		const saved = writeScratchpad(attemptId, subtestId, { strokes: nextStrokes, notes: nextNotes });
		setStorageWarning(
			saved
				? null
				: "Ruang penyimpanan perangkat penuh. Perubahan terbaru mungkin tidak tersimpan saat halaman dimuat ulang.",
		);
	};

	const commitStroke = (stroke: ScratchpadStroke) => {
		const nextStrokes = [...strokes, stroke];
		setPast((previous) => [...previous.slice(-(MAX_HISTORY_STEPS - 1)), strokes]);
		setFuture([]);
		setStrokes(nextStrokes);
		persist(nextStrokes, notes);
	};

	const handleUndo = () => {
		const previous = past.at(-1);
		if (!previous) return;
		setPast((entries) => entries.slice(0, -1));
		setFuture((entries) => [strokes, ...entries.slice(0, MAX_HISTORY_STEPS - 1)]);
		setStrokes(previous);
		persist(previous, notes);
	};

	const handleRedo = () => {
		const next = future[0];
		if (!next) return;
		setFuture((entries) => entries.slice(1));
		setPast((entries) => [...entries.slice(-(MAX_HISTORY_STEPS - 1)), strokes]);
		setStrokes(next);
		persist(next, notes);
	};

	const handleClearStrokes = () => {
		if (strokes.length === 0) return;
		setPast((entries) => [...entries.slice(-(MAX_HISTORY_STEPS - 1)), strokes]);
		setFuture([]);
		setStrokes([]);
		persist([], notes);
	};

	const handleNotesChange = (nextNotes: string) => {
		setNotes(nextNotes);
		setCopyError(null);
		persist(strokes, nextNotes);
	};

	const handleCopyNotes = () => {
		if (!notes.trim()) return;
		setCopyError(null);
		navigator.clipboard
			.writeText(notes)
			.then(() => showCopied("Tersalin"))
			.catch(() => {
				setCopyError("Gagal menyalin catatan. Pilih teks lalu salin secara manual.");
			});
	};

	return (
		<Tabs
			value={activeTab}
			onValueChange={(nextTab) => {
				if (nextTab) setActiveTab(nextTab);
			}}
			className="flex min-h-0 flex-1 flex-col"
		>
			<TabsList>
				<TabsTrigger value="canvas">Kanvas</TabsTrigger>
				<TabsTrigger value="notes">Catatan</TabsTrigger>
			</TabsList>

			<TabsContent value="canvas" className="flex min-h-0 flex-1 flex-col">
				<div className="flex min-h-0 flex-1 flex-col gap-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<ToggleGroup
							value={tool}
							onValueChange={(nextTool) => {
								if (nextTool) setTool(nextTool);
							}}
							aria-label="Alat gambar"
						>
							<ToggleGroupItem value="pen">
								<PencilSimpleIcon />
								Pena
							</ToggleGroupItem>
							<ToggleGroupItem value="eraser">
								<EraserIcon />
								Penghapus
							</ToggleGroupItem>
						</ToggleGroup>

						<fieldset aria-label="Warna tinta" className="flex items-center gap-1.5">
							{INK_OPTIONS.map((option) => {
								const isSelected = ink === option.value && tool === "pen";
								return (
									<button
										key={option.value}
										type="button"
										aria-label={option.label}
										aria-pressed={isSelected}
										onClick={() => {
											setInk(option.value);
											setTool("pen");
										}}
										className={cn(
											"focus-visible:ring-ring/50 inline-flex size-8 items-center justify-center rounded-full border transition-transform outline-none focus-visible:ring-2 active:scale-95",
											isSelected ? "border-foreground ring-ring/40 ring-2" : "border-border hover:border-foreground/40",
										)}
									>
										<span className={cn("size-4 rounded-full", option.swatchClass)} />
									</button>
								);
							})}
						</fieldset>
					</div>

					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="flex items-center gap-1.5">
							<Button type="button" variant="outline" size="xs" disabled={past.length === 0} onClick={handleUndo}>
								<ArrowCounterClockwiseIcon />
								Urungkan
							</Button>
							<Button type="button" variant="outline" size="xs" disabled={future.length === 0} onClick={handleRedo}>
								<ArrowClockwiseIcon />
								Ulangi
							</Button>
						</div>

						<Button
							type="button"
							variant="ghost-destructive"
							size="xs"
							disabled={strokes.length === 0}
							onClick={handleClearStrokes}
						>
							<TrashIcon />
							Hapus coretan
						</Button>
					</div>

					<ExamScratchpadCanvas strokes={strokes} tool={tool} ink={ink} onCommitStroke={commitStroke} />
					<ActionError error={storageWarning} />
				</div>
			</TabsContent>

			<TabsContent value="notes" className="flex min-h-0 flex-1 flex-col">
				<div className="flex min-h-0 flex-1 flex-col gap-3">
					<div className="flex min-h-0 flex-1 flex-col gap-2">
						<Label htmlFor="scratchpad-notes" className="sr-only">
							Catatan hitungan
						</Label>
						<Textarea
							id="scratchpad-notes"
							value={notes}
							onChange={(event) => handleNotesChange(event.target.value)}
							placeholder="Tulis langkah hitung di sini..."
							className="min-h-64 flex-1 resize-none"
						/>
					</div>

					<div className="flex flex-wrap items-center justify-between gap-2">
						<ActionError error={copyError ?? storageWarning} />
						<Button
							type="button"
							variant="outline"
							size="sm"
							isDone={isCopied}
							icon={<CopyIcon />}
							disabled={!notes.trim()}
							onClick={handleCopyNotes}
							className="ml-auto"
						>
							{isCopied ? "Tersalin" : "Salin catatan"}
						</Button>
					</div>
				</div>
			</TabsContent>
		</Tabs>
	);
}

export function ExamScratchpadSheet({
	tryoutId,
	open,
	onOpenChange,
}: {
	tryoutId: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);
	const attemptId = data?.attempt.id;
	const subtestId = data?.currentSubtest?.id;

	return (
		<Sheet open={open} onOpenChange={onOpenChange} side="right">
			<SheetContent className="flex h-dvh w-full max-w-full flex-col sm:max-w-lg">
				<SheetHeader className="text-left">
					<div className="flex flex-col gap-1 pr-8">
						<SheetTitle>Coret-coret</SheetTitle>
						<SheetDescription>
							Ruang hitung sementara untuk subtest ini. Tersimpan di perangkat ini sampai tryout selesai.
						</SheetDescription>
					</div>
				</SheetHeader>

				{attemptId !== undefined && subtestId !== undefined ? (
					<ScratchpadWorkspace key={`${attemptId}-${subtestId}`} attemptId={attemptId} subtestId={subtestId} />
				) : (
					<p className="text-muted-foreground text-sm">Memuat ruang coret-coret...</p>
				)}
			</SheetContent>
		</Sheet>
	);
}
