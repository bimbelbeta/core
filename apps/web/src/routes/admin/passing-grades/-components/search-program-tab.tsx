import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Item } from "@/components/ui/item";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";

interface SearchProgramTabProps {
	onProgramSelect: (program: { id: number; name: string }) => void;
}

export function SearchProgramTab({ onProgramSelect }: SearchProgramTabProps) {
	const [searchProgram, setSearchProgram] = useState("");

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
						<Item
							key={prog.id}
							variant="outline"
							size="sm"
							className="group w-full flex-nowrap text-left"
							render={(props) => (
								<button {...props} type="button" onClick={() => onProgramSelect({ id: prog.id, name: prog.name })} />
							)}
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
		</div>
	);
}
