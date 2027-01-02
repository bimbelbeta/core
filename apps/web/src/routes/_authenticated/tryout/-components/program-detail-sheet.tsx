import { ArrowSquareOutIcon, CheckIcon, MapPinIcon, TargetIcon, TrophyIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { ActionError } from "@/components/ui/action-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useDone } from "@/components/ui/use-done";
import { formatCount, formatRupiah, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { getAverageScore, getOfficialScores, getReadinessStatus, READINESS_META, SCORE_SCALE } from "../-utils/scores";
import { YearlyTrendChart } from "./program-yearly-trend-chart";

const percentFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

type UniversityDetail = BodyOutputs["university"]["find"]["university"];
type ProgramDetail = BodyOutputs["university"]["find"]["studyPrograms"][number];
type YearlyDataEntry = ProgramDetail["yearlyData"][number];

interface ProgramDetailSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	universityId: number | null;
	studyProgramId: number | null;
}

export function ProgramDetailSheet({ open, onOpenChange, universityId, studyProgramId }: ProgramDetailSheetProps) {
	return (
		<Sheet open={open} onOpenChange={onOpenChange} side="right">
			<SheetContent className="flex w-full flex-col sm:max-w-lg">
				{open && universityId !== null && studyProgramId !== null ? (
					<ProgramDetailContent
						key={`${universityId}-${studyProgramId}`}
						universityId={universityId}
						studyProgramId={studyProgramId}
					/>
				) : (
					<SheetHeader className="sr-only">
						<SheetTitle>Detail program studi</SheetTitle>
						<SheetDescription>Informasi lengkap program studi dan simulasi skor UTBK.</SheetDescription>
					</SheetHeader>
				)}
			</SheetContent>
		</Sheet>
	);
}

function getSafeWebsiteUrl(website: string | null) {
	if (!website) return null;
	try {
		const parsed = new URL(website);
		return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
	} catch {
		return null;
	}
}

function FallbackState({ title, error, onRetry }: { title: string; error: Error | null; onRetry: () => void }) {
	return (
		<>
			<SheetHeader className="sr-only">
				<SheetTitle>Detail program studi</SheetTitle>
				<SheetDescription>{title}</SheetDescription>
			</SheetHeader>
			<ErrorState title={title} error={error} onRetry={onRetry} />
		</>
	);
}

function ProgramDetailContent({ universityId, studyProgramId }: { universityId: number; studyProgramId: number }) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const [simulatedScore, setSimulatedScore] = useState<number | null>(null);
	const universityQuery = useQuery(orpc.university.find.queryOptions({ input: { id: universityId } }));
	const historyQuery = useQuery(orpc.tryout.history.queryOptions());
	const targetQuery = useQuery(orpc.userSettings.findTarget.queryOptions());
	const updateTargetMutation = useMutation(
		orpc.userSettings.update.mutationOptions({
			onSuccess: async () => {
				await showDone("Target program studi disimpan");
				await queryClient.invalidateQueries({ queryKey: orpc.userSettings.findTarget.queryKey() });
			},
		}),
	);

	if (universityQuery.isPending) return <ProgramDetailSkeleton />;
	if (universityQuery.isLoadingError || !universityQuery.data) {
		return (
			<FallbackState
				title="Detail program studi gagal dimuat"
				error={universityQuery.error}
				onRetry={universityQuery.refetch}
			/>
		);
	}

	const { university, studyPrograms } = universityQuery.data;
	const program = studyPrograms.find((item) => item.id === studyProgramId);
	if (!program) {
		return (
			<FallbackState
				title="Program studi tidak ditemukan"
				error={new Error("Data program studi tidak tersedia di PTN ini.")}
				onRetry={universityQuery.refetch}
			/>
		);
	}

	const studentAverage = getAverageScore(getOfficialScores(historyQuery.data ?? [], "utbk"), "utbk");
	const sortedYearly = [...program.yearlyData].sort((left, right) => right.year - left.year);
	const latestPassing = sortedYearly.find((entry) => entry.passingGrade !== null);
	const benchmarkScore = latestPassing?.passingGrade ?? program.averageScore;
	const competitiveness = sortedYearly.find(
		(entry) => entry.passedCount !== null && entry.applicantCount !== null && entry.applicantCount > 0,
	);
	const activeScore =
		simulatedScore ??
		(studentAverage === null ? 500 : Math.round(Math.min(SCORE_SCALE.utbk, Math.max(0, studentAverage))));
	const isCurrentTarget =
		targetQuery.data?.university?.id === university.id && targetQuery.data?.studyProgram?.id === program.id;

	return (
		<div className="flex flex-1 flex-col gap-5">
			<ProgramHeader university={university} program={program} isCurrentTarget={isCurrentTarget} />
			<ProgramMetadataGrid program={program} competitivenessEntry={competitiveness} />
			<Separator />
			<section className="flex flex-col gap-3">
				<Typography variant="card" as="h3">
					Tren passing grade
				</Typography>
				<YearlyTrendChart yearlyData={program.yearlyData} />
			</section>
			<Separator />
			<ScoreSimulatorSection
				activeScore={activeScore}
				simulatedScore={simulatedScore}
				studentAverage={studentAverage}
				benchmarkScore={benchmarkScore}
				benchmarkYear={latestPassing?.year ?? null}
				onScoreChange={setSimulatedScore}
				onReset={() => setSimulatedScore(null)}
			/>
			<div className="mt-auto flex flex-wrap items-center justify-end gap-3 border-t pt-4">
				<ActionError error={updateTargetMutation.error} className="mr-auto" />
				<Button
					type="button"
					isPending={updateTargetMutation.isPending}
					isDone={isDone}
					disabled={isCurrentTarget && !isDone}
					icon={isCurrentTarget && !isDone ? <CheckIcon /> : <TargetIcon />}
					onClick={() => updateTargetMutation.mutate({ universityId: university.id, studyProgramId: program.id })}
				>
					{isDone ? "Tersimpan" : isCurrentTarget ? "Target saat ini" : "Jadikan target"}
				</Button>
			</div>
		</div>
	);
}

function ProgramHeader({
	university,
	program,
	isCurrentTarget,
}: {
	university: UniversityDetail;
	program: ProgramDetail;
	isCurrentTarget: boolean;
}) {
	const safeWebsite = getSafeWebsiteUrl(university.website);
	return (
		<SheetHeader className="text-left">
			<div className="flex flex-col gap-3 pr-8">
				<div className="flex items-start gap-3">
					<UniversityLogo logo={university.logo} className="size-12 shrink-0" />
					<div className="flex min-w-0 flex-1 flex-col gap-1">
						<SheetTitle>{program.name}</SheetTitle>
						<SheetDescription>{university.name}</SheetDescription>
						{isCurrentTarget && (
							<Badge variant="info" className="mt-1">
								Target saat ini
							</Badge>
						)}
					</div>
				</div>
				<div className="text-muted-foreground text-meta flex flex-wrap items-center gap-x-4 gap-y-1.5">
					{university.location && (
						<span className="inline-flex items-center gap-1">
							<MapPinIcon className="size-3.5 shrink-0" aria-hidden />
							{university.location}
						</span>
					)}
					{university.rank !== null && (
						<span className="inline-flex items-center gap-1 tabular-nums">
							<TrophyIcon className="size-3.5 shrink-0" aria-hidden />
							Peringkat #{formatCount(university.rank)}
						</span>
					)}
					{safeWebsite && (
						<a
							href={safeWebsite}
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary inline-flex items-center gap-1 hover:underline"
						>
							Situs PTN
							<ArrowSquareOutIcon className="size-3.5 shrink-0" aria-hidden />
						</a>
					)}
				</div>
				{university.description && <Typography variant="caption">{university.description}</Typography>}
			</div>
		</SheetHeader>
	);
}

function ProgramMetadataGrid({
	program,
	competitivenessEntry,
}: {
	program: ProgramDetail;
	competitivenessEntry: YearlyDataEntry | undefined;
}) {
	const passedCount = competitivenessEntry?.passedCount ?? null;
	const applicantCount = competitivenessEntry?.applicantCount ?? null;
	const hasRatio = passedCount !== null && applicantCount !== null && applicantCount > 0;
	const items = [
		{
			label: "Daya tampung",
			value: program.capacity === null ? "–" : formatCount(program.capacity),
			caption: program.capacity === null ? "Belum tersedia" : "Kursi tersedia",
		},
		{
			label: "Keketatan",
			value: hasRatio ? `${percentFormatter.format((passedCount / applicantCount) * 100)}%` : "–",
			caption: hasRatio
				? `${formatCount(passedCount)} dari ${formatCount(applicantCount)} (${competitivenessEntry?.year})`
				: "Belum tersedia",
		},
		{ label: "Akreditasi", value: program.accreditation ?? "–", caption: program.category },
		{
			label: "UKT / Biaya kuliah",
			value: program.tuition === null ? "–" : formatRupiah(program.tuition),
			caption: program.tuition === null ? "Belum tersedia" : "Per semester",
		},
	];
	return (
		<dl className="grid grid-cols-2 gap-3">
			{items.map((item) => (
				<Card key={item.label} variant="inset">
					<div className="flex flex-col gap-1">
						<Typography variant="caption" as="dt">
							{item.label}
						</Typography>
						<dd className="flex flex-col gap-0.5">
							<span className="text-metric text-neutral-1000 tabular-nums">{item.value}</span>
							<Typography variant="caption" as="span" tabularNums>
								{item.caption}
							</Typography>
						</dd>
					</div>
				</Card>
			))}
		</dl>
	);
}

function ScoreSimulatorSection({
	activeScore,
	simulatedScore,
	studentAverage,
	benchmarkScore,
	benchmarkYear,
	onScoreChange,
	onReset,
}: {
	activeScore: number;
	simulatedScore: number | null;
	studentAverage: number | null;
	benchmarkScore: number;
	benchmarkYear: number | null;
	onScoreChange: (score: number) => void;
	onReset: () => void;
}) {
	const gap = activeScore - benchmarkScore;
	const readiness = READINESS_META[getReadinessStatus(activeScore, benchmarkScore)];
	const gapLabel =
		gap === 0
			? "Tepat di batas"
			: gap > 0
				? `Lebih ${formatScore(gap)} poin`
				: `Kurang ${formatScore(Math.abs(gap))} poin`;
	return (
		<section className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Typography variant="card" as="h3">
					Simulasi skor
				</Typography>
				{studentAverage !== null && simulatedScore !== null && (
					<Button type="button" variant="link" size="none" onClick={onReset}>
						Reset ke rata-rata
					</Button>
				)}
			</div>
			<Card variant="inset">
				<div className="flex flex-col gap-3">
					<div className="flex items-end justify-between gap-3">
						<div className="flex flex-col gap-0.5">
							<label htmlFor="score-simulator-range" className="text-meta text-muted-foreground">
								Skor UTBK simulasi
							</label>
							<span className="text-neutral-1000 text-2xl font-semibold tabular-nums">{formatScore(activeScore)}</span>
						</div>
						<div className="flex flex-col items-end gap-1">
							<Badge variant={readiness.variant}>{readiness.label}</Badge>
							<span className="text-meta font-medium text-neutral-800 tabular-nums">{gapLabel}</span>
						</div>
					</div>
					<input
						id="score-simulator-range"
						type="range"
						min={0}
						max={SCORE_SCALE.utbk}
						step={1}
						value={activeScore}
						onChange={(event) => onScoreChange(Number(event.currentTarget.value))}
						aria-describedby="score-simulator-hint"
						className="accent-primary-700 h-2 w-full cursor-pointer rounded-full"
					/>
					<div className="text-meta text-muted-foreground flex justify-between tabular-nums">
						<span>0</span>
						<span>
							Passing grade{benchmarkYear ? ` ${benchmarkYear}` : ""}: {formatScore(benchmarkScore)}
						</span>
						<span>{formatCount(SCORE_SCALE.utbk)}</span>
					</div>
					<Typography id="score-simulator-hint" variant="caption" tabularNums>
						{studentAverage !== null
							? `Rata-rata UTBK resmimu saat ini ${formatScore(studentAverage)}. Geser untuk menguji skenario skor lain.`
							: "Belum ada skor UTBK resmi. Geser slider untuk membandingkan simulasi skormu dengan passing grade."}
					</Typography>
				</div>
			</Card>
		</section>
	);
}

function ProgramDetailSkeleton() {
	return (
		<div className="flex flex-1 flex-col gap-5">
			<SheetHeader className="sr-only">
				<SheetTitle>Memuat detail program studi</SheetTitle>
				<SheetDescription>Sedang mengambil informasi program studi.</SheetDescription>
			</SheetHeader>
			<div className="flex items-start gap-3">
				<Skeleton className="size-12 shrink-0" />
				<div className="flex flex-1 flex-col gap-2">
					<Skeleton className="h-5 w-48 max-w-full" />
					<Skeleton className="h-4 w-36 max-w-full" />
				</div>
			</div>
			<div className="grid grid-cols-2 gap-3">
				{Array.from({ length: 4 }).map((_, index) => (
					// eslint-disable-next-line react/no-array-index-key -- skeleton items
					<Skeleton key={index.toString()} className="h-20 w-full" />
				))}
			</div>
			<Skeleton className="h-44 w-full" />
			<Skeleton className="h-32 w-full" />
		</div>
	);
}
