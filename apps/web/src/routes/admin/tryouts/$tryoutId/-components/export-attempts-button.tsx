import { CaretDownIcon, DownloadSimpleIcon, FileCsvIcon, FileXlsIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";
import { attemptsExportFileName, buildAttemptsTable, toCsv, toXlsxBlob } from "../-utils/attempts-export";

type ExportFormat = "csv" | "xlsx";

function downloadBlob(blob: Blob, fileName: string) {
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	URL.revokeObjectURL(url);
}

export function ExportAttemptsButton({ tryoutId }: { tryoutId: number }) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const [isEmptyOpen, setIsEmptyOpen] = useState(false);
	const { data: firstPage, isPending: isFirstPagePending } = useQuery(
		orpc.admin.tryout.attempts.list.queryOptions({ input: { id: tryoutId, limit: 10 } }),
	);

	const exportMutation = useMutation({
		mutationFn: async (format: ExportFormat) => {
			const data = await queryClient.fetchQuery(
				orpc.admin.tryout.attempts.export.queryOptions({ input: { id: tryoutId, includeRetakes: true }, staleTime: 0 }),
			);
			if (data.rows.length === 0) {
				setIsEmptyOpen(true);
				return;
			}
			const table = buildAttemptsTable(data);
			const fileName = attemptsExportFileName(data.tryout.title, new Date(), format);
			if (format === "csv") {
				downloadBlob(new Blob([toCsv(table)], { type: "text/csv;charset=utf-8" }), fileName);
			} else {
				downloadBlob(await toXlsxBlob(table), fileName);
			}
			void showDone(`Hasil tryout diekspor ke ${format.toUpperCase()}`);
		},
	});

	return (
		<div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
			<ActionError error={exportMutation.error} />
			{firstPage?.items.length === 0 ? (
				<Button
					variant="outline"
					size="xs"
					icon={<DownloadSimpleIcon />}
					className="self-start"
					onClick={() => setIsEmptyOpen(true)}
				>
					Ekspor hasil
				</Button>
			) : (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="outline"
								size="xs"
								icon={<DownloadSimpleIcon />}
								isPending={exportMutation.isPending}
								isDone={isDone}
								pendingText="Mengekspor..."
								disabled={isFirstPagePending}
								className="self-start"
							/>
						}
					>
						Ekspor hasil
						<CaretDownIcon className="text-muted-foreground" />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onSelect={() => exportMutation.mutate("xlsx")}>
							<FileXlsIcon /> Excel (.xlsx)
						</DropdownMenuItem>
						<DropdownMenuItem onSelect={() => exportMutation.mutate("csv")}>
							<FileCsvIcon /> CSV (.csv)
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
			<AlertDialog open={isEmptyOpen} onOpenChange={setIsEmptyOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Belum ada hasil untuk diekspor</AlertDialogTitle>
					</AlertDialogHeader>
					<AlertDialogBody>
						<AlertDialogDescription>
							Belum ada peserta yang mengerjakan tryout ini. Hasil bisa diekspor setelah ada percobaan pertama.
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
