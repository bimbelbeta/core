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

interface TryoutStartConfirmationProps {
	children: React.ReactNode;
	disabled?: boolean;
	tryoutId?: number;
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
	const tryoutCategory = (
		tryoutDetailQuery.data?.category ??
		tryoutSummary?.category ??
		featuredTryoutQuery.data?.category ??
		""
	).toLowerCase();
	const isUtbk = tryoutCategory === "utbk";
	const tryoutTitle =
		tryoutDetailQuery.data?.title ?? tryoutSummary?.title ?? featuredTryoutQuery.data?.title ?? "Mulai Tryout";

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
	const totalQuestions = sortedSubtests.reduce((sum, subtest) => sum + subtest.questionCount, 0);
	const totalDuration = sortedSubtests.reduce((sum, subtest) => sum + subtest.duration, 0);

	const handleStart = () => {
		startTryoutMutation.mutate({ id: targetTryoutId });
	};

	const startErrorMessage = startTryoutMutation.error?.message;

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild disabled={disabled}>
				{children}
			</DialogTrigger>
			<DialogContent size="lg">
				<DialogHeader>
					<DialogTitle>{tryoutTitle}</DialogTitle>
					<DialogDescription>Periksa informasi tryout sebelum mulai mengerjakan.</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 pt-2">
					{isUtbk && (
						<Card variant="panel" tone="info">
							<div className="flex items-start gap-3">
								<GraduationCapIcon className="text-primary-navy-700 mt-0.5 size-5 shrink-0" weight="fill" />
								<div className="space-y-0.5">
									<Typography variant="overline" tone="accent">
										Target Universitas
									</Typography>
									{targetUniversityQuery.isPending ? (
										<Skeleton className="h-5 w-48" />
									) : targetUniversityQuery.data?.university && targetUniversityQuery.data?.studyProgram ? (
										<>
											<Typography variant="subtitle4">
												{targetUniversityQuery.data.studyProgram.name} — {targetUniversityQuery.data.university.name}
											</Typography>
											{targetUniversityQuery.data.studyProgram.averageScore !== null && (
												<Typography variant="caption" tone="muted">
													Rata-rata skor: {targetUniversityQuery.data.studyProgram.averageScore}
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
					)}

					<div className="space-y-3">
						<div className="flex items-center justify-between gap-2">
							<Typography variant="subtitle4">Daftar Subtes</Typography>
							{sortedSubtests.length > 0 && (
								<Typography variant="caption" tone="muted">
									{sortedSubtests.length} Subtes · {totalQuestions} Soal · {totalDuration} Menit
								</Typography>
							)}
						</div>

						{tryoutDetailQuery.isPending ? (
							<div className="space-y-2">
								<Skeleton className="h-12 w-full" />
								<Skeleton className="h-12 w-full" />
								<Skeleton className="h-12 w-full" />
							</div>
						) : sortedSubtests.length > 0 ? (
							<Card variant="flush">
								<ul className="divide-y">
									{sortedSubtests.map((subtest, index) => (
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
		</Dialog>
	);
}
