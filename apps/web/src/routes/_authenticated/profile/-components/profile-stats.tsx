import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

const SUBJECT_PAGE_LIMIT = 100;

export function ProfileStats() {
	return (
		<div className="grid grid-cols-3 gap-2.5 md:gap-4">
			<FollowedClassesStat />
			<FinishedTryoutsStat />
			<CompletedMaterialsStat />
		</div>
	);
}

function FollowedClassesStat() {
	const { data, isPending } = useQuery(orpc.subject.list.queryOptions({ input: { limit: SUBJECT_PAGE_LIMIT } }));
	const followedClasses = data?.items.filter((subject) => subject.hasViewed).length ?? 0;

	return (
		<StatTile label="Kelas diikuti" valueClassName="text-secondary-800">
			{isPending ? <StatSkeleton /> : formatCount(followedClasses)}
		</StatTile>
	);
}

function FinishedTryoutsStat() {
	const { data, isPending } = useQuery(orpc.tryout.history.queryOptions());
	const finishedTryouts = new Set(
		data?.filter((attempt) => attempt.status === "finished").map((attempt) => attempt.tryout.id),
	).size;

	return (
		<StatTile label="Tryout selesai" valueClassName="text-primary-700">
			{isPending ? <StatSkeleton /> : formatCount(finishedTryouts)}
		</StatTile>
	);
}

function CompletedMaterialsStat() {
	const { data, isPending } = useQuery(orpc.subject.stats.queryOptions());

	return (
		<StatTile label="Materi dipelajari" valueClassName="text-tertiary-600">
			{isPending ? <StatSkeleton /> : formatCount(data?.materialsCompleted ?? 0)}
		</StatTile>
	);
}

function StatTile({ label, valueClassName, children }: { label: string; valueClassName: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5 rounded-2xl bg-white p-3.5 shadow-xs md:p-5">
			<p className={cn("text-2xl leading-normal font-bold tabular-nums md:text-3xl", valueClassName)}>{children}</p>
			<p className="text-xs text-neutral-800">{label}</p>
		</div>
	);
}

function StatSkeleton() {
	return <Skeleton className="my-1.5 h-6 w-10 md:h-7" />;
}
