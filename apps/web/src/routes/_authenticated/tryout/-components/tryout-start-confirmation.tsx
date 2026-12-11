import { GraduationCapIcon } from "@phosphor-icons/react";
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
	children: React.ReactElement;
	disabled?: boolean;
	tryoutId?: number;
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

function resolveTryoutMeta(
	summary?: { category?: string | null; title?: string | null },
	featured?: { category?: string | null; title?: string | null },
) {
	const category = (summary?.category ?? featured?.category ?? "").toLowerCase();
	const title = summary?.title ?? featured?.title ?? "Mulai Tryout";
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

	const tryoutSummary = publishedTryoutsQuery.data?.items.find((item) => item.id === targetTryoutId);
	const { isUtbk, title: tryoutTitle } = resolveTryoutMeta(tryoutSummary, featuredTryoutQuery.data);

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

	const startErrorMessage = startTryoutMutation.error?.message ?? null;

	const handleStart = () => {
		startTryoutMutation.mutate({ id: targetTryoutId });
	};

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={children} disabled={disabled} />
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

					<Card variant="panel" tone="muted">
						<Typography variant="body" tone="muted">
							Daftar subtes, jumlah soal, dan durasi akan ditampilkan saat pengerjaan dimulai.
						</Typography>
					</Card>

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
