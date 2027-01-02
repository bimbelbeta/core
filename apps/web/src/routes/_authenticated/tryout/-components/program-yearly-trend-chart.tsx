import type { CSSProperties } from "react";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Typography } from "@/components/ui/typography";
import { formatCount, formatScore } from "@/lib/formatter";
import type { BodyOutputs } from "@/lib/orpc";
import { SCORE_SCALE } from "../-utils/scores";

type YearlyDataEntry = BodyOutputs["university"]["find"]["studyPrograms"][number]["yearlyData"][number];

function getChartDomain(values: number[]) {
	const min = Math.max(0, Math.floor((Math.min(...values) - 40) / 50) * 50);
	const max = Math.min(SCORE_SCALE.utbk, Math.ceil((Math.max(...values) + 40) / 50) * 50);
	if (max - min >= 100) return { min, max };
	const nextMax = Math.min(SCORE_SCALE.utbk, min + 100);
	return { min: Math.max(0, nextMax - 100), max: nextMax };
}

export function YearlyTrendChart({ yearlyData }: { yearlyData: YearlyDataEntry[] }) {
	const points = yearlyData
		.filter((entry) => entry.passingGrade !== null || entry.averageGrade !== null)
		.sort((left, right) => left.year - right.year);

	if (points.length < 2) {
		const single = points[0];
		return (
			<Card variant="inset" tone="muted">
				<div className="flex flex-col gap-1">
					{single ? (
						<>
							<Typography weight="medium" tabularNums>
								Data {single.year}: passing grade{" "}
								{single.passingGrade === null ? "–" : formatScore(single.passingGrade)}
								{single.averageGrade !== null ? ` · rata-rata diterima ${formatScore(single.averageGrade)}` : ""}
							</Typography>
							<Typography variant="caption">Minimal 2 tahun data untuk menampilkan grafik tren.</Typography>
						</>
					) : (
						<Typography variant="caption">Belum ada data historis tahunan untuk program studi ini.</Typography>
					)}
				</div>
			</Card>
		);
	}

	const domain = getChartDomain(
		points.flatMap((entry) => [
			...(entry.passingGrade === null ? [] : [entry.passingGrade]),
			...(entry.averageGrade === null ? [] : [entry.averageGrade]),
		]),
	);
	const domainSpan = domain.max - domain.min;
	const toTop = (value: number) => Math.max(0, Math.min(100, 100 - ((value - domain.min) / domainSpan) * 100));
	const positioned = points.map((entry, index) => ({
		...entry,
		left: (index / (points.length - 1)) * 100,
		passingTop: entry.passingGrade === null ? null : toTop(entry.passingGrade),
		averageTop: entry.averageGrade === null ? null : toTop(entry.averageGrade),
	}));
	const passingPoints = positioned.filter((point) => point.passingTop !== null);
	const averagePoints = positioned.filter((point) => point.averageTop !== null);

	return (
		<figure className="flex flex-col gap-3">
			<figcaption className="text-meta flex flex-wrap gap-x-4 gap-y-1 text-neutral-800">
				<span className="flex items-center gap-1.5">
					<span className="bg-primary-700 h-0.5 w-4" />
					Passing grade
				</span>
				{averagePoints.length > 0 && (
					<span className="flex items-center gap-1.5">
						<span className="w-4 border-t-2 border-dashed border-neutral-700" />
						Rata-rata diterima
					</span>
				)}
			</figcaption>
			<div className="pt-2 pr-4 pl-12">
				<div className="relative h-40">
					<div className="text-meta absolute -inset-y-2 right-full mr-4 flex flex-col items-end justify-between text-neutral-700 tabular-nums">
						<span>{formatCount(domain.max)}</span>
						<span>{formatCount(Math.round((domain.min + domain.max) / 2))}</span>
						<span>{formatCount(domain.min)}</span>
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
						{averagePoints.length >= 2 && (
							<polyline
								points={averagePoints.map((point) => `${point.left},${point.averageTop}`).join(" ")}
								className="fill-none stroke-neutral-700"
								strokeWidth={2}
								strokeDasharray="6 4"
								strokeLinejoin="round"
								vectorEffect="non-scaling-stroke"
							/>
						)}
						{passingPoints.length >= 2 && (
							<polyline
								points={passingPoints.map((point) => `${point.left},${point.passingTop}`).join(" ")}
								className="stroke-primary-700 fill-none"
								strokeWidth={2}
								strokeLinejoin="round"
								vectorEffect="non-scaling-stroke"
							/>
						)}
					</svg>
					<ol aria-label="Data passing grade per tahun">
						{positioned.map((point) => {
							const anchorTop = point.passingTop ?? point.averageTop;
							if (anchorTop === null) return null;
							const pointStyle: CSSProperties & Record<"--point-left" | "--point-top", string> = {
								"--point-left": `${point.left}%`,
								"--point-top": `${anchorTop}%`,
							};
							return (
								<li
									key={point.year}
									className="absolute top-(--point-top) left-(--point-left) -translate-1/2"
									style={pointStyle}
								>
									<Tooltip delay={0}>
										<TooltipTrigger
											render={
												<button
													type="button"
													aria-label={`Tahun ${point.year}, passing grade ${point.passingGrade === null ? "tidak tersedia" : formatScore(point.passingGrade)}`}
													className="group flex size-7 items-center justify-center pointer-coarse:size-11"
												/>
											}
										>
											<span className="bg-primary-700 ring-card group-focus-visible:ring-primary-300 size-2.5 rounded-full ring-2 transition-transform duration-150 ease-(--ease-out) group-hover:scale-140 motion-reduce:transition-none" />
										</TooltipTrigger>
										<TooltipContent>
											<Typography weight="semibold" tabularNums>
												{point.year}
											</Typography>
											<Typography variant="caption" tabularNums>
												Passing grade: {point.passingGrade === null ? "–" : formatScore(point.passingGrade)}
											</Typography>
											{point.averageGrade !== null && (
												<Typography variant="caption" tabularNums>
													Rata-rata diterima: {formatScore(point.averageGrade)}
												</Typography>
											)}
										</TooltipContent>
									</Tooltip>
								</li>
							);
						})}
					</ol>
				</div>
				<div className="text-meta mt-3 flex justify-between text-neutral-700 tabular-nums">
					{positioned.map((point) => (
						<span key={point.year}>{point.year}</span>
					))}
				</div>
			</div>
		</figure>
	);
}
