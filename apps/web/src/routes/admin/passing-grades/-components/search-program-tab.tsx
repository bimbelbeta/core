import { MagnifyingGlassIcon, TrashIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item } from "@/components/ui/item";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

interface SearchProgramTabProps {
	onProgramSelect: (program: { id: number; name: string }) => void;
}

export function SearchProgramTab({ onProgramSelect }: SearchProgramTabProps) {
	const queryClient = useQueryClient();
	const [searchProgram, setSearchProgram] = useState("");
	const [deletingProgram, setDeletingProgram] = useState<{ id: number; name: string } | null>(null);

	const deleteStudyProgram = useMutation(
		orpc.admin.university.studyPrograms.remove.mutationOptions({
			onSuccess: () => {
				if (deletingProgram) toast.success(`${deletingProgram.name} dihapus dari semua universitas`);
				void queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setDeletingProgram(null);
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const {
		data: searchResults,
		isLoading: isSearchLoading,
		isLoadingError,
		error,
		refetch,
	} = useQuery(
		orpc.admin.university.studyPrograms.list.queryOptions({
			input: {
				search: searchProgram,
				limit: 20,
			},
		}),
	);

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-3 pt-2">
			<SearchInput
				value={searchProgram}
				onChange={setSearchProgram}
				placeholder="Cari program studi..."
				className="shrink-0"
			/>
			<div className="-m-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1">
				{isSearchLoading ? (
					Array.from({ length: 8 }).map((_, i) => (
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						<div key={i} className="flex items-center gap-3 rounded-md border px-3 py-2">
							<Skeleton className="h-4 flex-1" />
							<Skeleton className="h-4 w-16 shrink-0" />
						</div>
					))
				) : isLoadingError ? (
					<ErrorState title="Program studi gagal dimuat" error={error} onRetry={refetch} />
				) : searchResults?.items?.length === 0 ? (
					<div className="flex flex-col items-center gap-2 py-8 text-center">
						<div className="bg-muted flex size-10 items-center justify-center rounded-lg">
							<MagnifyingGlassIcon className="text-muted-foreground size-5" />
						</div>
						<div>
							<Typography weight="medium" variant="body">
								Tidak ditemukan
							</Typography>
							<Typography variant="caption">Coba kata kunci lain atau buat program studi baru.</Typography>
						</div>
					</div>
				) : searchResults?.items ? (
					searchResults.items.map((prog) => (
						<Item key={prog.id} variant="outline" size="sm" className="group w-full flex-nowrap text-left">
							<button
								type="button"
								className="flex min-w-0 flex-1 items-center gap-2 text-left"
								onClick={() => onProgramSelect({ id: prog.id, name: prog.name })}
							>
								<div className="min-w-0 flex-1">
									<Typography truncate weight="medium" variant="body" as="span" className="block">
										{prog.name}
									</Typography>
									{prog.description && (
										<Typography truncate variant="caption" as="span" className="block">
											{prog.description}
										</Typography>
									)}
								</div>
								<Badge variant="outline" className="shrink-0">
									{prog.category}
								</Badge>
							</button>
							<Button
								type="button"
								variant="ghost-destructive"
								size="icon-xs"
								aria-label={`Hapus program studi ${prog.name} dari semua universitas`}
								onClick={() => setDeletingProgram({ id: prog.id, name: prog.name })}
							>
								<TrashIcon className="size-4" />
							</Button>
						</Item>
					))
				) : !searchProgram ? (
					<div className="flex flex-col items-center gap-2 py-8 text-center">
						<div className="bg-muted flex size-10 items-center justify-center rounded-lg">
							<MagnifyingGlassIcon className="text-muted-foreground size-5" />
						</div>
						<div>
							<Typography weight="medium" variant="body">
								Cari program studi
							</Typography>
							<Typography variant="caption">Ketik nama program untuk mencari.</Typography>
						</div>
					</div>
				) : null}
			</div>

			<AdminDeleteConfirm
				open={deletingProgram !== null}
				onOpenChange={(open) => {
					if (!open) setDeletingProgram(null);
				}}
				title={deletingProgram ? `Hapus “${deletingProgram.name}” secara permanen?` : "Hapus program studi?"}
				description="Program studi ini akan dihapus dari daftar utama dan dari semua universitas yang menautkannya, beserta seluruh data passing grade tahunannya. Tindakan ini tidak dapat dibatalkan."
				confirmLabel="Hapus program studi"
				onConfirm={async () => {
					if (deletingProgram) await deleteStudyProgram.mutateAsync({ id: deletingProgram.id });
				}}
			/>
		</div>
	);
}
