import { MagnifyingGlassIcon, TrashIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item } from "@/components/ui/item";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { DeleteStudyProgramConfirm } from "./delete-study-program-confirm";

interface SearchProgramTabProps {
	onProgramSelect: (program: { id: number; name: string }) => void;
}

function SearchProgramEmpty({ title, caption }: { title: string; caption: string }) {
	return (
		<div className="flex flex-col items-center gap-2 py-8 text-center">
			<div className="bg-muted flex size-10 items-center justify-center rounded-lg">
				<MagnifyingGlassIcon className="text-muted-foreground size-5" />
			</div>
			<div>
				<Typography weight="medium" variant="body">
					{title}
				</Typography>
				<Typography variant="caption">{caption}</Typography>
			</div>
		</div>
	);
}

function SearchProgramResults({
	searchProgram,
	onProgramSelect,
	onRequestDelete,
}: {
	searchProgram: string;
	onProgramSelect: (program: { id: number; name: string }) => void;
	onRequestDelete: (program: { id: number; name: string }) => void;
}) {
	const {
		data: searchResults,
		isLoading,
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

	if (isLoading) {
		return Array.from({ length: 8 }).map((_, i) => (
			// eslint-disable-next-line react/no-array-index-key -- skeleton items
			<div key={i} className="flex items-center gap-3 rounded-md border px-3 py-2">
				<Skeleton className="h-4 flex-1" />
				<Skeleton className="h-4 w-16 shrink-0" />
			</div>
		));
	}

	if (isLoadingError) {
		return <ErrorState title="Program studi gagal dimuat" error={error} onRetry={refetch} />;
	}

	const items = searchResults?.items;
	if (!items) {
		return searchProgram ? null : (
			<SearchProgramEmpty title="Cari program studi" caption="Ketik nama program untuk mencari." />
		);
	}

	if (items.length === 0) {
		return <SearchProgramEmpty title="Tidak ditemukan" caption="Coba kata kunci lain atau buat program studi baru." />;
	}

	return items.map((prog) => (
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
				onClick={() => onRequestDelete({ id: prog.id, name: prog.name })}
			>
				<TrashIcon className="size-4" />
			</Button>
		</Item>
	));
}

export function SearchProgramTab({ onProgramSelect }: SearchProgramTabProps) {
	const [searchProgram, setSearchProgram] = useState("");
	const [deletingProgram, setDeletingProgram] = useState<{ id: number; name: string } | null>(null);

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-3 pt-2">
			<SearchInput
				value={searchProgram}
				onChange={setSearchProgram}
				placeholder="Cari program studi..."
				className="shrink-0"
			/>
			<div className="-m-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1">
				<SearchProgramResults
					searchProgram={searchProgram}
					onProgramSelect={onProgramSelect}
					onRequestDelete={setDeletingProgram}
				/>
			</div>

			<DeleteStudyProgramConfirm program={deletingProgram} onClose={() => setDeletingProgram(null)} />
		</div>
	);
}
