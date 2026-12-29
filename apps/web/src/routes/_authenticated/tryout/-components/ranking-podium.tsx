import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { useRankingOverview } from "../-hooks/use-ranking-overview";

export type Medal = "gold" | "silver" | "bronze";

export const MEDAL_BY_RANK: Record<number, Medal> = { 1: "gold", 2: "silver", 3: "bronze" };

const MEDAL_STYLES = {
	gold: {
		disc: "/images/ranking/disc-gold.svg",
		ring: "/images/ranking/ring-gold.svg",
		digit: "text-gold-600",
		pillar: "from-gold-100 to-gold-200 h-36 sm:h-68",
		name: "text-gold-800",
		plate: "text-gold-800",
		base: "bg-gold-300",
	},
	silver: {
		disc: "/images/ranking/disc-silver.svg",
		ring: "/images/ranking/ring-silver.svg",
		digit: "text-silver-600",
		pillar: "from-silver-100 to-silver-200 h-28 sm:h-50",
		name: "text-silver-800",
		plate: "text-silver-800",
		base: "bg-silver-300",
	},
	bronze: {
		disc: "/images/ranking/disc-bronze.svg",
		ring: "/images/ranking/ring-bronze.svg",
		digit: "text-bronze-600",
		pillar: "from-bronze-100 to-bronze-200 h-24 sm:h-40",
		name: "text-bronze-800",
		plate: "text-bronze-800",
		base: "bg-bronze-300",
	},
} as const;

const PODIUM_ORDER = [1, 0, 2];

export function RankingPodium({ tryoutId }: { tryoutId: number }) {
	const { data, isPending } = useRankingOverview(tryoutId);

	if (isPending) return <RankingPodiumSkeleton />;

	const topThree = (data?.items ?? []).slice(0, 3);
	if (topThree.length === 0) return null;

	return (
		<ol aria-label="Tiga peringkat teratas" className="flex items-end justify-center gap-2 sm:gap-3">
			{PODIUM_ORDER.flatMap((index) => {
				const entry = topThree[index];
				if (entry === undefined) return [];
				const medal = MEDAL_BY_RANK[entry.rank] ?? "bronze";
				const style = MEDAL_STYLES[medal];

				return (
					<li key={entry.userId} className="flex min-w-0 flex-col items-center">
						<MedalBadge medal={medal} rank={entry.rank} />
						<div
							className={cn(
								"flex w-22 flex-col items-center gap-2.5 rounded-t-md bg-linear-to-b px-2 pt-4 sm:w-30 sm:px-2.5",
								style.pillar,
							)}
						>
							<span
								title={entry.name}
								className={cn(
									"line-clamp-2 w-full text-center text-xs leading-tight wrap-anywhere sm:text-sm",
									style.name,
								)}
							>
								{entry.name}
							</span>
							<span
								className={cn(
									"flex w-full items-center justify-center rounded-lg bg-white/70 px-2 py-0.5 text-base font-bold whitespace-nowrap tabular-nums sm:text-xl",
									style.plate,
								)}
							>
								{formatCount(entry.score)}
							</span>
						</div>
						<div className={cn("h-3.5 w-24 rounded-md sm:w-34", style.base)} />
					</li>
				);
			})}
		</ol>
	);
}

export function RankingPodiumSkeleton() {
	return (
		<ol aria-hidden className="flex items-end justify-center gap-2 sm:gap-3">
			{PODIUM_ORDER.map((index) => {
				const rank = index + 1;
				const medal = MEDAL_BY_RANK[rank] ?? "bronze";
				const style = MEDAL_STYLES[medal];

				return (
					<li key={rank} className="flex min-w-0 flex-col items-center">
						<MedalBadge medal={medal} rank={rank} />
						<div
							className={cn(
								"flex w-22 flex-col items-center gap-2.5 rounded-t-md bg-linear-to-b px-2 pt-4 sm:w-30 sm:px-2.5",
								style.pillar,
							)}
						>
							<div className="flex h-5 w-full items-center justify-center">
								<Skeleton className="h-3 w-14" />
							</div>
							<div className="flex h-7 w-full items-center justify-center rounded-lg bg-white/70 sm:h-8">
								<Skeleton className="h-4 w-10" />
							</div>
						</div>
						<div className={cn("h-3.5 w-24 rounded-md sm:w-34", style.base)} />
					</li>
				);
			})}
		</ol>
	);
}

function MedalBadge({ medal, rank }: { medal: Medal; rank: number }) {
	const style = MEDAL_STYLES[medal];

	return (
		<div aria-hidden className="relative h-23 w-19.5 shrink-0">
			<img
				alt=""
				width={20}
				height={44}
				src="/images/ranking/ribbon-left.svg"
				className="absolute top-10 left-5 h-11 w-5"
			/>
			<img
				alt=""
				width={20}
				height={44}
				src="/images/ranking/ribbon-right.svg"
				className="absolute top-10 left-9.5 h-11 w-5"
			/>
			<img alt="" width={64} height={64} src={style.disc} className="absolute top-0 left-1.75 size-16" />
			<img alt="" width={50} height={50} src={style.ring} className="absolute top-1.75 left-3.5 size-12.5" />
			<span
				className={cn(
					"absolute top-0 left-1.75 flex size-16 items-center justify-center text-3xl font-bold",
					style.digit,
				)}
			>
				{rank}
			</span>
			<img
				alt=""
				width={12}
				height={12}
				src="/images/ranking/sparkle-large.svg"
				className="absolute top-2 left-4 size-3"
			/>
			<img
				alt=""
				width={12}
				height={12}
				src="/images/ranking/sparkle-large.svg"
				className="absolute top-11 left-13 size-3"
			/>
			<img
				alt=""
				width={6}
				height={6}
				src="/images/ranking/sparkle-small.svg"
				className="absolute top-1 left-7 size-1.5"
			/>
		</div>
	);
}
