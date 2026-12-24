import { DownloadSimpleIcon, FileCsvIcon, FileXlsIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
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

	const exportMutation = useMutation({
		mutationFn: async (format: ExportFormat) => {
			const data = await queryClient.fetchQuery(
				orpc.admin.tryout.attempts.export.queryOptions({ input: { id: tryoutId }, staleTime: 0 }),
			);
			if (data.rows.length === 0) {
				toast.error("Belum ada hasil percobaan untuk diekspor");
				return;
			}
			const table = buildAttemptsTable(data);
			const fileName = attemptsExportFileName(tryoutId, new Date(), format);
			if (format === "csv") {
				downloadBlob(new Blob([toCsv(table)], { type: "text/csv;charset=utf-8" }), fileName);
			} else {
				downloadBlob(await toXlsxBlob(table), fileName);
			}
			toast.success(`Hasil tryout berhasil diekspor ke ${format.toUpperCase()}`);
		},
		onError: (error) => toast.error(getErrorMessage(error)),
	});

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						size="xs"
						isPending={exportMutation.isPending}
						pendingText="Mengekspor..."
						disabled={exportMutation.isPending}
						className="self-start"
					/>
				}
			>
				<DownloadSimpleIcon />
				Ekspor Hasil CSV atau XLSX
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onSelect={() => exportMutation.mutate("csv")}>
					<FileCsvIcon /> Unduh CSV
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => exportMutation.mutate("xlsx")}>
					<FileXlsIcon /> Unduh XLSX
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
