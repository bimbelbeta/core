import { ClipboardTextIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";

export function ResultsActivity() {
	const attempts = useQuery(orpc.tryout.history.queryOptions());

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
			{attempts.isPending ? (
				<>
					<ResultsActivitySkeleton />
					<ResultsActivitySkeleton />
					<ResultsActivitySkeleton />
				</>
			) : attempts.data?.length === 0 || attempts.isError ? (
				<div className="col-span-full">
					<EmptyState
						icon={<ClipboardTextIcon className="text-muted-foreground size-14" weight="duotone" />}
						title="Kamu belum mengikuti tryout apapun"
						desc="Pilih tryout yang tersedia di atas untuk mulai mengerjakan."
					/>
				</div>
			) : (
				attempts.data?.map((result) => (
					<ResultCard
						key={result.id}
						attemptId={result.id}
						title={result.tryout.title}
						score={result.score ?? 0}
						maxScore={result.maxScore}
					/>
				))
			)}
		</div>
	);
}

function ResultsActivitySkeleton() {
	return (
		<Card variant="panel">
			<Skeleton className="h-6 w-3/4" />
			<Separator className="my-0" />
			<Skeleton className="h-6 w-20 translate-y-1" />
			<div className="mt-auto flex items-center justify-between">
				<Skeleton className="h-9 w-24" />
				<Skeleton className="h-8 w-24" />
			</div>
		</Card>
	);
}

type ResultCardProps = {
	attemptId: number;
	title: string;
	score: number;
	maxScore: number;
};

const ResultCard = memo(function ResultCard({ attemptId, title, score, maxScore }: ResultCardProps) {
	return (
		<Card variant="panel">
			<Typography variant="subtitle4">{title}</Typography>
			<Separator className="my-0" />
			<div className="text-muted-foreground translate-y-1 text-base">Total Score</div>
			<div className="mt-auto flex items-center justify-between">
				<span className="text-3xl">
					{score} <span className="text-base">/ {maxScore}</span>
				</span>
				<Button
					size="sm"
					render={<Link to="/tryout/results/$attemptId" params={{ attemptId: attemptId.toString() }} />}
				>
					Lihat Hasil
				</Button>
			</div>
		</Card>
	);
});
