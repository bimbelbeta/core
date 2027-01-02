import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { getOfficialScores, SCORE_SCALE } from "../-utils/scores";
import type { TryoutLevel } from "../-utils/scores";

const MAX_POINTS = 10;

export function ScoreTrendChart({ level }: { level: TryoutLevel }) {
	const history = useQuery(orpc.tryout.history.queryOptions());
	const target = useQuery({ ...orpc.userSettings.findTarget.queryOptions(), enabled: level === "utbk" });

	const scale = SCORE_SCALE[level];
	const toTop = (score: number) => 100 - (Math.min(score, scale) / scale) * 100;
	const scores = getOfficialScores(history.data ?? [], level).slice(-MAX_POINTS);
	const targetScore = level === "utbk" ? (target.data?.studyProgram?.averageScore ?? null) : null;
	const points = scores.map((entry, index) => ({
		...entry,
		left: scores.length > 1 ? (index / (scores.length - 1)) * 100 : 50,
		top: toTop(entry.score),
	}));
	const targetTop = targetScore === null ? null : toTop(targetScore);
	const firstPoint = points[0];
	const lastPoint = points.at(-1);

	return (
		<figure className="flex flex-col gap-3">
			{level === "utbk" && target.isPending ? (
				<div className="text-meta flex h-4 items-center gap-4" aria-hidden>
					<Skeleton className="h-3 w-20" />
					<Skeleton className="h-3 w-24" />
				</div>
			) : (
				targetScore !== null && (
					<figcaption className="text-meta flex flex-wrap gap-x-4 gap-y-1 text-neutral-800">
						<span className="flex items-center gap-1.5">
							<span className="bg-primary-700 h-0.5 w-4" />
							Skor kamu
						</span>
						<span className="flex items-center gap-1.5">
							<span className="w-4 border-t-2 border-dashed border-neutral-700" />
							Target {formatScore(targetScore)}
						</span>
					</figcaption>
				)
			)}
			<div className="pt-2 pr-4 pl-14">
				<div className="relative h-44 sm:h-56">
					<div className="text-meta absolute -inset-y-2 right-full mr-5 flex flex-col items-end justify-between text-neutral-700 tabular-nums">
						<span>{formatCount(scale)}</span>
						<span>{formatCount(scale / 2)}</span>
						<span>0</span>
					</div>
					<svg
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						className="absolute inset-0 size-full overflow-visible"
						aria-hidden
					>
						{[0, 50, 100].map((gridTop) => (
							<line
								key={gridTop}
								x1={0}
								x2={100}
								y1={gridTop}
								y2={gridTop}
								className="stroke-neutral-200"
								vectorEffect="non-scaling-stroke"
							/>
						))}
						{targetTop !== null && (
							<line
								x1={0}
								x2={100}
								y1={targetTop}
								y2={targetTop}
								className="stroke-neutral-700"
								strokeWidth={2}
								strokeDasharray="6 4"
								vectorEffect="non-scaling-stroke"
							/>
						)}
						<polyline
							points={points.map((point) => `${point.left},${point.top}`).join(" ")}
							className="stroke-primary-700 fill-none"
							strokeWidth={2}
							strokeLinejoin="round"
							vectorEffect="non-scaling-stroke"
						/>
					</svg>
					{history.isPending ? (
						<Skeleton className="absolute inset-0" />
					) : (
						<ol aria-label="Skor per tryout">
							{points.map((point) => {
								const pointStyle: CSSProperties & Record<"--point-left" | "--point-top", string> = {
									"--point-left": `${point.left}%`,
									"--point-top": `${point.top}%`,
								};
								return (
									<li
										key={point.attemptId}
										className="absolute top-(--point-top) left-(--point-left) -translate-1/2"
										style={pointStyle}
									>
										<Tooltip delay={0}>
											<TooltipTrigger
												render={
													<Link
														to="/tryout/results/$attemptId"
														params={{ attemptId: point.attemptId.toString() }}
														aria-label={`${point.title}, ${formatDateMedium(point.date)}, skor ${formatScore(point.score)}`}
														className="group flex size-7 items-center justify-center pointer-coarse:size-11"
													/>
												}
											>
												<span className="bg-primary-700 ring-card group-focus-visible:ring-primary-300 size-2.5 rounded-full ring-2 transition-transform duration-150 ease-(--ease-out) group-hover:scale-140 motion-reduce:transition-none" />
											</TooltipTrigger>
											<TooltipContent>
												<Typography weight="semibold" tabularNums>
													{formatScore(point.score)}
												</Typography>
												<Typography variant="caption" tabularNums>
													{point.title} · {formatDateMedium(point.date)}
												</Typography>
											</TooltipContent>
										</Tooltip>
									</li>
								);
							})}
						</ol>
					)}
				</div>
				<div className="text-meta mt-4 flex h-4 justify-between text-neutral-700 tabular-nums">
					{firstPoint &&
						lastPoint &&
						(points.length === 1 ? (
							<span className="mx-auto">{formatDateMedium(firstPoint.date)}</span>
						) : (
							<>
								<span>{formatDateMedium(firstPoint.date)}</span>
								<span>{formatDateMedium(lastPoint.date)}</span>
							</>
						))}
				</div>
			</div>
			{history.isPending ? (
				<Skeleton className="h-4 w-56 max-w-full sm:hidden" aria-hidden />
			) : (
				lastPoint && (
					<Typography variant="caption" className="sm:hidden" tabularNums>
						Terakhir: <span className="text-foreground font-semibold">{formatScore(lastPoint.score)}</span> ·{" "}
						{lastPoint.title} ({formatDateMedium(lastPoint.date)})
					</Typography>
				)
			)}
		</figure>
	);
}
