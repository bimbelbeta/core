import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { CaretLeftIcon, CaretRightIcon, TrophyIcon } from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState, InlineError } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { formatDaysAgo } from "@/lib/format-date";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { BodyInputs } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { RANKING_PAGE_SIZE, useRankingOverview } from "../-hooks/use-ranking-overview";
import { MEDAL_BY_RANK, RankingPodium, RankingPodiumSkeleton } from "./ranking-podium";
import type { Medal } from "./ranking-podium";

type Cursor = Pick<BodyInputs["tryout"]["ranking"], "after" | "before">;

const ALL_UNIVERSITIES = "semua";
const ROW_SKELETON_KEYS = ["first", "second", "third", "fourth", "fifth"];

const ROW_STYLES: Record<Medal | "self" | "default", { row: string; badge: string }> = {
	gold: { row: "border-gold-200 bg-gold-50 text-gold-900", badge: "bg-gold-400 text-gold-800" },
	silver: { row: "border-silver-200 bg-silver-50 text-silver-900", badge: "bg-silver-400 text-silver-800" },
	bronze: { row: "border-bronze-200 bg-bronze-50 text-bronze-900", badge: "bg-bronze-400 text-bronze-900" },
	self: { row: "border-secondary-500 bg-secondary-100 text-neutral-1000", badge: "" },
	default: { row: "border-primary-200 bg-white text-neutral-1000", badge: "" },
};

function useFinishedTryouts(level: TryoutLevel) {
	const query = useQuery(orpc.tryout.list.queryOptions({ input: { limit: 100, level } }));
	return {
		...query,
		finished: (query.data?.items ?? []).filter(
			(tryout) => tryout.attemptStatus === "finished" || (tryout.attemptNumber ?? 0) > 1,
		),
	};
}

export function TryoutRanking({ level }: { level: TryoutLevel }) {
	const { finished, isPending, isLoadingError, error, refetch } = useFinishedTryouts(level);
	const { data: history } = useQuery(orpc.tryout.history.queryOptions());
	const officialAttempts = new Map(
		history?.filter((attempt) => attempt.attemptNumber === 1).map((attempt) => [attempt.tryout.id, attempt]),
	);
	const { tryout: selectedTryoutId } = useSearch({ from: "/_authenticated/tryout/" });
	const navigate = useNavigate();
	const tryout = finished.find((item) => item.id === selectedTryoutId) ?? finished[0];

	if (isPending) {
		return (
			<section className="flex flex-col gap-4" aria-busy>
				<Card variant="panel" tone="secondary" className="sm:flex-row sm:items-center">
					<div className="flex min-w-0 flex-1 flex-col gap-1">
						<Typography>Posisimu saat ini</Typography>
						<div className="flex h-7 items-center sm:h-9">
							<Skeleton className="h-5 w-64 max-w-full sm:h-7" />
						</div>
						<Skeleton className="h-4 w-28" />
					</div>
					<div className="border-secondary-300/60 flex shrink-0 items-center justify-between gap-2 border-t pt-3 sm:flex-col sm:items-end sm:gap-1 sm:border-t-0 sm:pt-0">
						<Typography>Skor resmimu</Typography>
						<Skeleton className="h-7 w-20 sm:h-9 sm:w-24" />
					</div>
				</Card>
				<Card variant="panel">
					<div className="flex flex-col gap-3">
						<div className="flex h-7 items-center max-sm:justify-center">
							<Skeleton className="h-5 w-64 max-w-full" />
						</div>
						<Skeleton className="h-9 w-full" />
					</div>
					<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
						<div className="lg:shrink-0">
							<RankingPodiumSkeleton />
						</div>
						<Card variant="list" tone="primary" className="min-w-0 flex-1">
							<div className="text-primary-800 flex h-11 items-center gap-4 pr-4 pl-3 text-xs">
								<span className="flex w-14 shrink-0 justify-center">Peringkat</span>
								<span className="flex-1">Nama</span>
								<span className="min-w-10 text-right">Skor</span>
							</div>
							<RankingRowsSkeleton withTarget={level === "utbk"} />
						</Card>
					</div>
				</Card>
			</section>
		);
	}

	if (isLoadingError) {
		return (
			<Card variant="panel">
				<ErrorState title="Peringkat gagal dimuat" error={error} onRetry={refetch} />
			</Card>
		);
	}

	if (!tryout) {
		return (
			<Card variant="panel">
				<EmptyState
					icon={
						<span className="bg-secondary-100/50 text-secondary-700 flex size-16 items-center justify-center rounded-full">
							<TrophyIcon className="size-8" />
						</span>
					}
					title="Belum ada peringkat"
					desc={`Selesaikan tryout ${level.toUpperCase()} untuk melihat posisimu dibanding peserta lain.`}
					action={
						<Button render={<Link to="/tryout" search={{ level, tab: "daftar" }} resetScroll={false} />}>
							Lihat tryout
						</Button>
					}
				/>
			</Card>
		);
	}

	return (
		<section className="flex flex-col gap-4">
			{finished.length > 1 && (
				<Select
					value={tryout.id.toString()}
					onValueChange={(value) =>
						void navigate({
							to: "/tryout",
							search: { level, tab: "ranking", tryout: Number(value) },
							replace: true,
							resetScroll: false,
						})
					}
				>
					<SelectTrigger aria-label="Pilih tryout" className="w-full sm:w-80">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{finished.map((item) => {
							const attempt = officialAttempts.get(item.id);
							return (
								<SelectItem
									key={item.id}
									value={item.id.toString()}
									description={
										attempt &&
										`Dikerjakan ${formatDaysAgo(attempt.completedAt ?? attempt.startedAt)} · Skor ${formatCount(attempt.score ?? 0)}`
									}
								>
									{item.title}
								</SelectItem>
							);
						})}
					</SelectContent>
				</Select>
			)}
			<RankingPosition tryoutId={tryout.id} />
			<RankingBoard key={tryout.id} tryoutId={tryout.id} level={level} />
		</section>
	);
}

function RankingPosition({ tryoutId }: { tryoutId: number }) {
	const { data, isPending, isLoadingError, refetch } = useRankingOverview(tryoutId);
	const myRank = data?.myRank;

	return (
		<Card variant="panel" tone="secondary" className="sm:flex-row sm:items-center">
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<Typography>Posisimu saat ini</Typography>
				{isPending ? (
					<>
						<div className="flex h-7 items-center sm:h-9">
							<Skeleton className="h-5 w-64 max-w-full sm:h-7" />
						</div>
						<Skeleton className="h-4 w-28" />
					</>
				) : isLoadingError ? (
					<InlineError title="Posisimu gagal dimuat" onRetry={refetch} />
				) : (
					<>
						<p className="text-primary-800 text-xl font-bold tabular-nums sm:text-3xl">
							{myRank
								? `#${formatCount(myRank.rank)} dari ${formatCount(myRank.totalParticipants)} peserta`
								: "Belum masuk peringkat"}
						</p>
						{myRank && (
							<Typography variant="caption" tone="accent" tabularNums>
								Top {formatScore(myRank.percentile)}% peserta
							</Typography>
						)}
					</>
				)}
			</div>
			{isPending ? (
				<div className="border-secondary-300/60 flex shrink-0 items-center justify-between gap-2 border-t pt-3 sm:flex-col sm:items-end sm:gap-1 sm:border-t-0 sm:pt-0">
					<Typography>Skor resmimu</Typography>
					<Skeleton className="h-7 w-20 sm:h-9 sm:w-24" />
				</div>
			) : (
				myRank && (
					<div className="border-secondary-300/60 flex shrink-0 items-baseline justify-between gap-2 border-t pt-3 sm:flex-col sm:items-end sm:gap-1 sm:border-t-0 sm:pt-0">
						<Typography>Skor resmimu</Typography>
						<p className="text-primary-800 text-xl font-bold tabular-nums sm:text-3xl">{formatCount(myRank.score)}</p>
					</div>
				)
			)}
		</Card>
	);
}

function RankingBoard({ tryoutId, level }: { tryoutId: number; level: TryoutLevel }) {
	const { finished } = useFinishedTryouts(level);
	const title = finished.find((item) => item.id === tryoutId)?.title;
	const [search, setSearch] = useState("");
	const [universityId, setUniversityId] = useState<number | undefined>(undefined);
	const [cursor, setCursor] = useState<Cursor>({});
	const isFiltered = search !== "" || universityId !== undefined;

	const universities = useQuery({
		...orpc.university.list.queryOptions({ input: { limit: 500 } }),
		enabled: level === "utbk",
	});
	const selectedUniversity = universities.data?.items.find((university) => university.id === universityId);
	const overview = useRankingOverview(tryoutId);
	const ranking = useQuery({
		...orpc.tryout.ranking.queryOptions({
			input: { id: tryoutId, limit: RANKING_PAGE_SIZE, search: search || undefined, universityId, ...cursor },
		}),
		placeholderData: keepPreviousData,
	});

	const session = authClient.useSession();
	const userId = session.data?.user.id;
	const items = ranking.data?.items ?? [];
	const pageInfo = ranking.data?.pageInfo;
	const myRank = overview.data?.myRank;
	const showOwnRow = !isFiltered && myRank && !items.some((item) => item.userId === userId);

	return (
		<Card variant="panel">
			<div className="flex flex-col gap-3">
				<Typography variant="section" as="h2" weight="bold" className="max-sm:text-center">
					Papan peringkat {title}
				</Typography>
				<SearchInput
					value={search}
					onChange={(value) => {
						setSearch(value);
						setCursor({});
					}}
					onReset={
						isFiltered
							? () => {
									setSearch("");
									setUniversityId(undefined);
									setCursor({});
								}
							: undefined
					}
					placeholder="Cari peserta"
					filters={
						level === "utbk" && (
							<Select
								value={universityId?.toString() ?? ALL_UNIVERSITIES}
								onValueChange={(value) => {
									setUniversityId(value === ALL_UNIVERSITIES ? undefined : Number(value));
									setCursor({});
								}}
							>
								<SelectTrigger aria-label="Filter target PTN" variant="segment">
									<span className="flex min-w-0 items-center gap-2">
										{selectedUniversity && (
											<UniversityLogo logo={selectedUniversity.logo} className="size-4 shrink-0" />
										)}
										<span className="max-w-20 truncate sm:max-w-60">{selectedUniversity?.name ?? "Semua PTN"}</span>
									</span>
								</SelectTrigger>
								<SelectContent search={{ placeholder: "Cari PTN", empty: "PTN tidak ditemukan." }}>
									<SelectItem value={ALL_UNIVERSITIES}>Semua PTN</SelectItem>
									{universities.data?.items.map((university) => (
										<SelectItem
											key={university.id}
											value={university.id.toString()}
											leading={<UniversityLogo logo={university.logo} className="size-7 shrink-0" />}
											description={university.location ?? undefined}
										>
											{university.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)
					}
				/>
				{universities.isLoadingError && <InlineError title="Daftar PTN gagal dimuat" onRetry={universities.refetch} />}
			</div>

			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
				<div className="empty:hidden lg:shrink-0">
					<RankingPodium tryoutId={tryoutId} />
				</div>

				<Card variant="list" tone="primary" className="min-w-0 flex-1">
					<div className="text-primary-800 flex h-11 items-center gap-4 pr-4 pl-3 text-xs">
						<span className="flex w-14 shrink-0 justify-center">Peringkat</span>
						<span className="flex-1">Nama</span>
						<span className="min-w-10 text-right">Skor</span>
					</div>

					{ranking.isPending ? (
						<RankingRowsSkeleton withTarget={level === "utbk"} />
					) : ranking.isLoadingError ? (
						<ErrorState title="Papan peringkat gagal dimuat" error={ranking.error} onRetry={ranking.refetch} />
					) : items.length === 0 ? (
						<div className="px-3 py-8">
							<Typography tone="muted" className="text-center">
								{isFiltered ? "Peserta tidak ditemukan." : "Belum ada peserta yang menyelesaikan tryout ini."}
							</Typography>
						</div>
					) : (
						<ol
							aria-label="Papan peringkat"
							className={cn("flex flex-col gap-1.5", ranking.isPlaceholderData && "opacity-60")}
						>
							{items.map((item) => (
								<RankingRow
									key={item.userId}
									rank={item.rank}
									name={item.userId === userId ? `${item.name} (Kamu)` : item.name}
									score={item.score}
									target={
										level === "utbk" && item.targetUniversityName
											? [item.targetStudyProgramName, item.targetUniversityName].filter(Boolean).join(" · ")
											: null
									}
									isSelf={item.userId === userId}
								/>
							))}
							{showOwnRow && (
								<>
									<li aria-hidden className="flex h-11 items-center gap-4 pr-4 pl-3 text-sm">
										<span className="flex w-14 shrink-0 justify-center">…</span>
										<span className="flex-1">…</span>
										<span>…</span>
									</li>
									<RankingRow
										rank={myRank.rank}
										name={`${session.data?.user.name ?? "Kamu"} (Kamu)`}
										score={myRank.score}
										target={null}
										isSelf
									/>
								</>
							)}
						</ol>
					)}

					{pageInfo && (pageInfo.hasPreviousPage || pageInfo.hasNextPage) && (
						<div className="flex items-center justify-between gap-2 pt-2">
							<Button
								variant="outline-secondary"
								size="sm"
								disabled={!pageInfo.hasPreviousPage || !pageInfo.startCursor}
								onClick={() => !ranking.isPlaceholderData && setCursor({ before: pageInfo.startCursor ?? undefined })}
							>
								<CaretLeftIcon />
								Sebelumnya
							</Button>
							<Button
								variant="outline-secondary"
								size="sm"
								disabled={!pageInfo.hasNextPage || !pageInfo.endCursor}
								onClick={() => !ranking.isPlaceholderData && setCursor({ after: pageInfo.endCursor ?? undefined })}
							>
								Selanjutnya
								<CaretRightIcon />
							</Button>
						</div>
					)}
				</Card>
			</div>
		</Card>
	);
}

function RankingRowsSkeleton({ withTarget = false }: { withTarget?: boolean }) {
	return (
		<ol aria-hidden className="flex flex-col gap-1.5">
			{ROW_SKELETON_KEYS.map((key) => (
				<li
					key={key}
					className={cn("flex min-h-11 items-center gap-4 rounded-md border py-2 pr-4 pl-3", ROW_STYLES.default.row)}
				>
					<span className="flex min-w-14 shrink-0 justify-center">
						<Skeleton className="size-7" />
					</span>
					<span className="flex min-w-0 flex-1 flex-col">
						<span className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-40 max-w-full" />
						</span>
						{withTarget && (
							<span className="flex h-4 items-center">
								<Skeleton className="h-3 w-56 max-w-full" />
							</span>
						)}
					</span>
					<Skeleton className="h-3.5 w-10 shrink-0" />
				</li>
			))}
		</ol>
	);
}

type RankingRowProps = {
	rank: number;
	name: string;
	score: number;
	target: string | null;
	isSelf: boolean;
};

function RankingRow({ rank, name, score, target, isSelf }: RankingRowProps) {
	const medal = MEDAL_BY_RANK[rank];
	const style = ROW_STYLES[isSelf ? "self" : (medal ?? "default")];

	return (
		<li
			aria-current={isSelf ? "true" : undefined}
			className={cn("flex min-h-11 items-center gap-4 rounded-md border py-2 pr-4 pl-3 text-sm", style.row)}
		>
			<span className="flex min-w-14 shrink-0 justify-center">
				<span
					className={cn(
						"flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 tabular-nums",
						medal && !isSelf && style.badge,
						medal && isSelf && ROW_STYLES[medal].badge,
					)}
				>
					{formatCount(rank)}
				</span>
			</span>
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="truncate">{name}</span>
				{target && <span className="text-muted-foreground truncate text-xs">{target}</span>}
			</span>
			<span className="min-w-10 shrink-0 text-right font-medium tabular-nums">{formatCount(score)}</span>
		</li>
	);
}
