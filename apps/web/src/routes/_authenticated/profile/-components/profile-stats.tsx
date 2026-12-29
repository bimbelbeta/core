import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { InlineError } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

const SUBJECT_PAGE_LIMIT = 100;

export function ProfileStats() {
	return (
		<div className="grid grid-cols-3 gap-2 md:gap-4">
			<FollowedClassesStat />
			<FinishedTryoutsStat />
			<CompletedMaterialsStat />
		</div>
	);
}

function FollowedClassesStat() {
	const { data, isPending, isLoadingError, refetch } = useQuery(
		orpc.subject.list.queryOptions({ input: { limit: SUBJECT_PAGE_LIMIT } }),
	);
	const followedClasses = data?.items.filter((subject) => subject.hasViewed).length ?? 0;

	return (
		<StatTile label="Kelas diikuti" valueClassName="text-secondary-800">
			{isPending ? <StatSkeleton /> : isLoadingError ? <InlineError onRetry={refetch} /> : formatCount(followedClasses)}
		</StatTile>
	);
}

function FinishedTryoutsStat() {
	const { data, isPending, isLoadingError, refetch } = useQuery(orpc.tryout.history.queryOptions());
	const finishedTryouts = new Set(
		data?.flatMap((attempt) => (attempt.status === "finished" ? [attempt.tryout.id] : [])),
	).size;

	return (
		<StatTile label="Tryout selesai" valueClassName="text-primary-700">
			{isPending ? <StatSkeleton /> : isLoadingError ? <InlineError onRetry={refetch} /> : formatCount(finishedTryouts)}
		</StatTile>
	);
}

function CompletedMaterialsStat() {
	const { data, isPending, isLoadingError, refetch } = useQuery(orpc.subject.stats.queryOptions());

	return (
		<StatTile label="Materi dipelajari" valueClassName="text-tertiary-600">
			{isPending ? (
				<StatSkeleton />
			) : isLoadingError ? (
				<InlineError onRetry={refetch} />
			) : (
				formatCount(data?.materialsCompleted ?? 0)
			)}
		</StatTile>
	);
}

function StatTile({ label, valueClassName, children }: { label: string; valueClassName: string; children: ReactNode }) {
	return (
		<Card variant="stat">
			<div className={cn("text-2xl leading-normal font-bold tabular-nums md:text-3xl", valueClassName)}>{children}</div>
			<p className="text-xs text-neutral-800">{label}</p>
		</Card>
	);
}

function StatSkeleton() {
	return (
		<div className="flex h-9 items-center md:h-11.25">
			<Skeleton className="h-6 w-10 md:h-7.5" />
		</div>
	);
}
