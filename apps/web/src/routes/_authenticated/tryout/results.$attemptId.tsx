import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import ErrorComponent from "@/components/shared/error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tryout/results/$attemptId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { attemptId: rawAttemptId } = Route.useParams();
	const attemptId = parseRouteParamToNumber(rawAttemptId);
	const navigate = useNavigate();
	const session = authClient.useSession();
	const [showPremiumDialog, setShowPremiumDialog] = useState(false);

	const { data, isPending, error } = useQuery(
		orpc.tryout.result.queryOptions({
			input: { attemptId: attemptId },
		}),
	);

	const target = useQuery(orpc.userSettings.findTarget.queryOptions());

	if (isPending) {
		return (
			<>
				<div className="space-y-4">
					<Skeleton className="h-10 w-32" />
					<Skeleton className="h-10 w-64" />
				</div>
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					<Skeleton className="h-48" />
					<Skeleton className="h-48" />
				</div>
				<div className="space-y-4">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="h-96 w-full" />
				</div>
			</>
		);
	}

	const passingGrade = target.data?.studyProgram?.averageScore || 600;

	const tryoutCategory = (data?.tryout?.category ?? "").toString().toLowerCase();
	if (error || !data) {
		return <ErrorComponent error={error} />;
	}

	const subtestScores = new Map(data.subtestAttempts.map((sa) => [sa.subtestId, sa.score]));

	const score = data.score ?? 0;
	const scaledPassingGrade = data.maxScore > 0 ? Math.round((passingGrade / 1000) * data.maxScore) : passingGrade;
	const isPassed = score >= scaledPassingGrade;

	return (
		<>
			{/* Header Section */}
			<div className="space-y-6">
				<Button variant="default" asChild>
					<Link to="/tryout">
						<ArrowLeftIcon className="mr-2 size-4" />
						Kembali
					</Link>
				</Button>

				<Typography variant="display">Berikut Hasil Tryoutmu!</Typography>
			</div>

			{/* Score Cards */}
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
				{/* Score */}
				<Card tone="info">
					<CardHeader>
						<CardTitle>Skor</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="flex items-baseline gap-2 tabular-nums">
							<span className="text-primary-navy-700 text-5xl font-semibold">{score}</span>
							<span className="text-muted-foreground text-xl font-medium">/ {data.maxScore}</span>
						</div>
					</CardContent>
				</Card>

				{tryoutCategory === "utbk" ? (
					<Card tone="success" className="relative overflow-hidden">
						<CardHeader className="flex items-center justify-between">
							<CardTitle className="mr-2 min-w-0">
								Passing Grade
								{target.data?.studyProgram && (
									<Typography truncate variant="caption">
										{target.data.studyProgram.name} {target.data.university.name}
									</Typography>
								)}
							</CardTitle>
							<Badge variant={isPassed ? "success" : "danger"}>{isPassed ? "Lulus" : "Tidak Lulus"}</Badge>
						</CardHeader>
						<CardContent className="mt-auto">
							<div className="flex items-baseline gap-2 tabular-nums">
								<span className={cn("text-5xl font-semibold", isPassed ? "text-green-800" : "text-destructive")}>
									{scaledPassingGrade}
								</span>
								<span className="text-muted-foreground text-xl font-medium">/ {data.maxScore}</span>
							</div>
						</CardContent>
					</Card>
				) : null}
			</div>

			{/* Details Section */}
			<div className="space-y-6">
				<div className="space-y-1">
					<Typography variant="title" as="h2">
						Lihat Lebih Detail
					</Typography>
					<Typography tone="muted">Buka untuk melihat setiap jawabanmu</Typography>
				</div>

				<Card variant="flush">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Nama Subtes</TableHead>
								<TableHead>Score</TableHead>
								<TableHead>Durasi</TableHead>
								<TableHead className="w-25 text-right" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{data.tryout.subtests.map((subtest) => {
								const score = subtestScores.get(subtest.id);

								return (
									<TableRow key={subtest.id}>
										<TableCell>{subtest.name}</TableCell>
										<TableCell>
											<span className="tabular-nums">{score ?? 0}</span>
										</TableCell>
										<TableCell>
											<span className="tabular-nums">{subtest.duration} Menit</span>
										</TableCell>
										<TableCell className="text-right">
											<Button
												size="icon-xs"
												aria-label={`Lihat pembahasan ${subtest.name}`}
												onClick={() => {
													if (
														hasActivePremium(session.data?.user.premiumExpiresAt) ||
														data.usedCredit ||
														data.usedAccessCode
													) {
														navigate({
															to: "/tryout/review/$attemptId/$subtestId",
															params: {
																attemptId: attemptId.toString(),
																subtestId: subtest.id.toString(),
															},
														});
													} else {
														setShowPremiumDialog(true);
													}
												}}
											>
												<ArrowRightIcon className="size-4 text-white" weight="bold" />
											</Button>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</Card>
			</div>

			<Dialog open={showPremiumDialog} onOpenChange={setShowPremiumDialog}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Ups, belum premium!</DialogTitle>
						<DialogDescription>
							Maaf, fitur review hanya tersedia untuk pengguna premium. Silakan upgrade akun kamu untuk melihat
							pembahasan lengkap!
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setShowPremiumDialog(false)}>
							Tutup
						</Button>
						<Button asChild>
							<Link to="/premium">Upgrade Sekarang</Link>
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
