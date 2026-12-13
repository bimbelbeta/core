import { ClockIcon, GraduationCapIcon, ListChecksIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { TargetSelectionForm } from "@/routes/_authenticated/-components/target-selection-dialog";

interface TryoutStartConfirmationProps {
	children: React.ReactElement;
	disabled?: boolean;
	tryoutId?: number;
}

interface SubtestSummary {
	id: number;
	name: string;
	order: number;
	questionCount: number;
	duration: number;
}

interface TargetUniversitySummaryProps {
	isPending: boolean;
	universityName?: string;
	studyProgramName?: string;
	averageScore?: number | null;
}

function TargetUniversitySummary({
	isPending,
	universityName,
	studyProgramName,
	averageScore,
}: TargetUniversitySummaryProps) {
	return (
		<Card variant="panel" tone="info">
			<div className="flex items-start gap-3">
				<GraduationCapIcon className="text-primary-navy-700 mt-0.5 size-5 shrink-0" weight="fill" />
				<div className="space-y-0.5">
					<Typography variant="overline" tone="accent">
						Target Universitas
					</Typography>
					{isPending ? (
						<Skeleton className="h-5 w-48" />
					) : universityName && studyProgramName ? (
						<>
							<Typography variant="subtitle4">
								{studyProgramName} — {universityName}
							</Typography>
							{averageScore !== null && averageScore !== undefined && (
								<Typography variant="caption" tone="muted">
									Rata-rata skor: {averageScore}
								</Typography>
							)}
						</>
					) : (
						<Typography variant="body" tone="muted">
							Target universitas belum diatur.
						</Typography>
					)}
				</div>
			</div>
		</Card>
	);
}

interface SubtestsSummaryListProps {
	isPending: boolean;
	subtests: SubtestSummary[];
}

function SubtestsSummaryList({ isPending, subtests }: SubtestsSummaryListProps) {
	const totalQuestions = subtests.reduce((sum, subtest) => sum + subtest.questionCount, 0);
	const totalDuration = subtests.reduce((sum, subtest) => sum + subtest.duration, 0);

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between gap-2">
				<Typography variant="subtitle4">Daftar Subtes</Typography>
				{subtests.length > 0 && (
					<Typography variant="caption" tone="muted">
						{subtests.length} Subtes · {totalQuestions} Soal · {totalDuration} Menit
					</Typography>
				)}
			</div>

			{isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-12 w-full" />
					<Skeleton className="h-12 w-full" />
					<Skeleton className="h-12 w-full" />
				</div>
			) : subtests.length > 0 ? (
				<Card variant="flush">
					<ul className="divide-y">
						{subtests.map((subtest, index) => (
							<li key={subtest.id} className="flex items-center justify-between gap-3 px-4 py-3">
								<div className="flex min-w-0 items-center gap-3">
									<span className="bg-primary-100 text-primary-800 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
										{subtest.order ?? index + 1}
									</span>
									<Typography variant="body" weight="medium" truncate>
										{subtest.name}
									</Typography>
								</div>
								<div className="text-muted-foreground flex shrink-0 items-center gap-3 text-xs">
									<span className="inline-flex items-center gap-1">
										<ListChecksIcon className="size-3.5" />
										{subtest.questionCount} Soal
									</span>
									<span className="inline-flex items-center gap-1">
										<ClockIcon className="size-3.5" />
										{subtest.duration} Menit
									</span>
								</div>
							</li>
						))}
					</ul>
				</Card>
			) : (
				<Card variant="panel" tone="muted">
					<Typography variant="body" tone="muted">
						Daftar subtes, jumlah soal, dan durasi akan ditampilkan saat pengerjaan dimulai.
					</Typography>
				</Card>
			)}
		</div>
	);
}

function resolveTryoutMeta(
	detail?: { category?: string | null; title?: string | null },
	summary?: { category?: string | null; title?: string | null },
	featured?: { category?: string | null; title?: string | null },
) {
	const category = (detail?.category ?? summary?.category ?? featured?.category ?? "").toLowerCase();
	const title = detail?.title ?? summary?.title ?? featured?.title ?? "Mulai Tryout";
	return { isUtbk: category === "utbk", title };
}

export function TryoutStartConfirmation({ children, disabled = false, tryoutId }: TryoutStartConfirmationProps) {
	const [isOpen, setIsOpen] = useState(false);
	const router = useRouter();
	const queryClient = useQueryClient();

	const featuredTryoutQuery = useQuery({
		...orpc.tryout.featured.queryOptions(),
		enabled: tryoutId === undefined,
	});
	const targetTryoutId = tryoutId ?? featuredTryoutQuery.data?.id;

	const publishedTryoutsQuery = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		enabled: isOpen,
		retry: false,
		meta: { skipErrorToast: true },
	});

	const tryoutDetailQuery = useQuery({
		...orpc.tryout.find.queryOptions({ input: { id: targetTryoutId ?? 0 } }),
		enabled: isOpen && targetTryoutId !== undefined,
		retry: false,
		meta: { skipErrorToast: true },
	});

	const tryoutSummary = publishedTryoutsQuery.data?.items.find((item) => item.id === targetTryoutId);
	const { isUtbk, title: tryoutTitle } = resolveTryoutMeta(
		tryoutDetailQuery.data,
		tryoutSummary,
		featuredTryoutQuery.data,
	);

	const targetUniversityQuery = useQuery({
		...orpc.userSettings.findTarget.queryOptions(),
		enabled: isOpen && isUtbk,
	});

	const startTryoutMutation = useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: () => {
				setIsOpen(false);
				if (targetTryoutId) {
					queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: targetTryoutId } }) });
					router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: targetTryoutId.toString() } });
				}
			},
		}),
	);

	if (!targetTryoutId) return null;

	const sortedSubtests = [...(tryoutDetailQuery.data?.subtests ?? [])].sort((a, b) => a.order - b.order);
	const startErrorMessage = startTryoutMutation.error?.message ?? null;

	const handleStart = () => {
		startTryoutMutation.mutate({ id: targetTryoutId });
	};

	const needsTarget = isUtbk && targetUniversityQuery.isSuccess && !targetUniversityQuery.data.studyProgram;

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={children} disabled={disabled} />
			{needsTarget ? (
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Masukkan Target Universitas</DialogTitle>
						<DialogDescription>Nantinya, akan kita bandingkan passing grade</DialogDescription>
					</DialogHeader>
					<TargetSelectionForm onSaved={handleStart} submitLabel="Mulai Sekarang" />
				</DialogContent>
			) : (
				<DialogContent size="lg">
					<DialogHeader>
						<DialogTitle>{tryoutTitle}</DialogTitle>
						<DialogDescription>Periksa informasi tryout sebelum mulai mengerjakan.</DialogDescription>
					</DialogHeader>

					<div className="space-y-4 pt-2">
						{isUtbk && (
							<TargetUniversitySummary
								isPending={targetUniversityQuery.isPending}
								universityName={targetUniversityQuery.data?.university?.name}
								studyProgramName={targetUniversityQuery.data?.studyProgram?.name}
								averageScore={targetUniversityQuery.data?.studyProgram?.averageScore}
							/>
						)}

						<SubtestsSummaryList isPending={tryoutDetailQuery.isPending} subtests={sortedSubtests} />

						{startErrorMessage && <Typography tone="destructive">{startErrorMessage}</Typography>}
					</div>

					<DialogFooter>
						<Button variant="outline" onClick={() => setIsOpen(false)} disabled={startTryoutMutation.isPending}>
							Batal
						</Button>
						<Button
							isPending={startTryoutMutation.isPending}
							onClick={handleStart}
							disabled={startTryoutMutation.isPending}
						>
							Mulai Kerjakan
						</Button>
					</DialogFooter>
				</DialogContent>
			)}
		</Dialog>
	);
}
