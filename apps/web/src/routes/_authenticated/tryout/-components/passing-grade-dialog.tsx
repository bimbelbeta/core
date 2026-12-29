import { SmileySadIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

const initialPageParam = (): string | undefined => undefined;

export function PassingGradeTable() {
	const [searchQuery, setSearchQuery] = useState("");
	const scrollRef = useRef<HTMLDivElement>(null);

	const { data, isPending, isLoadingError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
		useInfiniteQuery(
			orpc.university.listPrograms.infiniteOptions({
				input: (pageParam) => ({
					after: pageParam,
					limit: 20,
					search: searchQuery || undefined,
				}),
				getNextPageParam: (lastPage) => (lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : undefined),
				initialPageParam: initialPageParam(),
			}),
		);

	const programs = data?.pages.flatMap((page) => page.items) ?? [];

	const handleScroll = () => {
		const el = scrollRef.current;
		if (!el || isFetchingNextPage || !hasNextPage) return;
		if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
			void fetchNextPage();
		}
	};

	return (
		<section className="flex flex-col gap-4">
			<SearchInput
				value={searchQuery}
				onChange={setSearchQuery}
				placeholder="Cari nama kampus atau jurusan"
				aria-label="Cari program studi"
				debounceMs={300}
				className="sm:max-w-md"
			/>

			<div
				ref={scrollRef}
				onScroll={handleScroll}
				className="border-input @container max-h-160 overflow-auto overscroll-contain rounded-lg border bg-white"
			>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Program studi</TableHead>
							<TableHead className="w-16 text-right sm:w-24">Rank</TableHead>
							<TableHead className="w-32 text-right">Passing grade</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{isPending ? (
							<PassingGradeRowsSkeleton rows={10} />
						) : isLoadingError ? (
							<TableRow>
								<TableCell colSpan={3}>
									<div className="w-cq sticky left-0 -m-2">
										<ErrorState title="Passing grade gagal dimuat" error={error} onRetry={refetch} />
									</div>
								</TableCell>
							</TableRow>
						) : programs.length === 0 ? (
							<TableRow>
								<TableCell colSpan={3} className="text-center">
									{searchQuery
										? `Tidak ada program studi untuk "${searchQuery}". Coba kata kunci lain.`
										: "Belum ada daftar program studi."}{" "}
									<SmileySadIcon className="inline" />
								</TableCell>
							</TableRow>
						) : (
							<>
								{programs.map((program) => (
									<TableRow key={`${program.id}-${program.studyProgram}`}>
										<TableCell className="whitespace-normal">
											<div className="flex items-center gap-3">
												<UniversityLogo logo={program.logo} />
												<TableRowStack title={program.studyProgram} subtitle={program.name} />
											</div>
										</TableCell>
										<TableCell className="text-right">
											<span className="tabular-nums">{program.rank === null ? "–" : formatCount(program.rank)}</span>
										</TableCell>
										<TableCell className="text-right">
											<span className="tabular-nums">{program.score === null ? "–" : formatScore(program.score)}</span>
										</TableCell>
									</TableRow>
								))}
								{isFetchingNextPage && <PassingGradeRowsSkeleton rows={2} />}
							</>
						)}
					</TableBody>
				</Table>
			</div>
		</section>
	);
}

function PassingGradeRowsSkeleton({ rows }: { rows: number }) {
	return (
		<>
			{Array.from({ length: rows }).map((_, i) => (
				// eslint-disable-next-line react/no-array-index-key -- skeleton items
				<TableRow key={i.toString()}>
					<TableCell className="whitespace-normal">
						<div className="flex items-center gap-3">
							<Skeleton className="size-10 shrink-0" />
							<div className="min-w-0 flex-1">
								<div className="flex h-5 items-center">
									<Skeleton className="h-3.5 w-44 max-w-full" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-32 max-w-full" />
								</div>
							</div>
						</div>
					</TableCell>
					<TableCell className="text-right">
						<div className="flex h-5 items-center justify-end">
							<Skeleton className="h-3.5 w-8" />
						</div>
					</TableCell>
					<TableCell className="text-right">
						<div className="flex h-5 items-center justify-end">
							<Skeleton className="h-3.5 w-14" />
						</div>
					</TableCell>
				</TableRow>
			))}
		</>
	);
}
