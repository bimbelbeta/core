import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { useRankingOverview } from "../-hooks/use-ranking-overview";

export type Medal = "gold" | "silver" | "bronze";

export const MEDAL_BY_RANK: Record<number, Medal> = { 1: "gold", 2: "silver", 3: "bronze" };

const MEDAL_STYLES = {
	gold: {
		discFill: "var(--color-gold-400)",
		ringFill: "#FBD25F",
		digit: "text-gold-900",
		pillar: "from-gold-100 to-gold-200 h-36 sm:h-68",
		name: "text-gold-800",
		plate: "text-gold-800",
		base: "bg-gold-300",
	},
	silver: {
		discFill: "var(--color-silver-400)",
		ringFill: "#D8E0E6",
		digit: "text-silver-900",
		pillar: "from-silver-100 to-silver-200 h-28 sm:h-50",
		name: "text-silver-800",
		plate: "text-silver-800",
		base: "bg-silver-300",
	},
	bronze: {
		discFill: "var(--color-bronze-400)",
		ringFill: "#F2986C",
		digit: "text-bronze-900",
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
			<svg
				preserveAspectRatio="none"
				width={20}
				height={44}
				viewBox="0 0 19.448 43.758"
				fill="none"
				className="text-primary-500 absolute top-10 left-5 h-11 w-5 overflow-visible"
			>
				<path d="M3.6465 0H19.448V43.758L9.724 37.0728L0 43.758L3.6465 0Z" fill="currentColor" />
			</svg>
			<svg
				preserveAspectRatio="none"
				width={20}
				height={44}
				viewBox="0 0 19.448 43.758"
				fill="none"
				className="text-primary-400 absolute top-10 left-9.5 h-11 w-5 overflow-visible"
			>
				<path d="M15.8015 0H0V43.758L9.724 37.0728L19.448 43.758L15.8015 0Z" fill="currentColor" />
			</svg>
			<svg
				preserveAspectRatio="none"
				width={64}
				height={64}
				viewBox="0 0 63.206 63.206"
				fill="none"
				className="absolute top-0 left-1.75 size-16 overflow-visible"
			>
				<circle cx="31.603" cy="31.603" r="31.603" fill={style.discFill} />
			</svg>
			<svg
				preserveAspectRatio="none"
				width={50}
				height={50}
				viewBox="0 0 49.8355 49.8355"
				fill="none"
				className="absolute top-1.75 left-3.5 size-12.5 overflow-visible"
			>
				<circle
					cx="24.9177"
					cy="24.9177"
					r="24.1581"
					fill={style.ringFill}
					fillOpacity="0.35"
					strokeWidth="1.51938"
					stroke={style.ringFill}
				/>
			</svg>
			<span
				className={cn(
					"absolute top-0 left-1.75 flex size-16 items-center justify-center text-3xl font-bold",
					style.digit,
				)}
			>
				{rank}
			</span>
			<svg
				preserveAspectRatio="none"
				width={12}
				height={12}
				viewBox="0 0 12.155 12.155"
				fill="none"
				className="absolute top-2 left-4 size-3 overflow-visible text-white"
			>
				<path
					d="M6.0775 0L7.65765 4.49735L12.155 6.0775L7.65765 7.65765L6.0775 12.155L4.49735 7.65765L0 6.0775L4.49735 4.49735L6.0775 0Z"
					fill="currentColor"
				/>
			</svg>
			<svg
				preserveAspectRatio="none"
				width={12}
				height={12}
				viewBox="0 0 12.155 12.155"
				fill="none"
				className="absolute top-11 left-13 size-3 overflow-visible text-white"
			>
				<path
					d="M6.0775 0L7.65765 4.49735L12.155 6.0775L7.65765 7.65765L6.0775 12.155L4.49735 7.65765L0 6.0775L4.49735 4.49735L6.0775 0Z"
					fill="currentColor"
				/>
			</svg>
			<svg
				preserveAspectRatio="none"
				width={6}
				height={6}
				viewBox="0 0 5.46975 5.46975"
				fill="none"
				className="absolute top-1 left-7 size-1.5 overflow-visible text-white"
			>
				<path
					d="M2.73487 0L3.44594 2.02381L5.46975 2.73487L3.44594 3.44594L2.73487 5.46975L2.02381 3.44594L0 2.73487L2.02381 2.02381L2.73487 0Z"
					fill="currentColor"
				/>
			</svg>
		</div>
	);
}
