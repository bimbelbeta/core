import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";

export function TryoutInfoBar() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const { levelLabel, unit } = useExamUnit();

	if (!data) return null;

	return (
		<div className="sm:border-primary-200 flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3 sm:rounded-xl sm:border sm:bg-white sm:px-5.5 sm:py-1.5 sm:shadow-sm">
			<div className="flex min-w-0 items-center gap-3">
				<Typography as="h1" variant="subtitle2" tone="accent" truncate>
					{data.title}
				</Typography>
				<span className="bg-secondary-100 text-secondary-800 shrink-0 rounded-full px-3 py-0.5 text-xs">
					{levelLabel}
				</span>
			</div>
			{data.currentSubtest && (
				<>
					<span aria-hidden className="bg-primary-200 hidden h-6 w-px shrink-0 sm:block" />
					<div className="text-muted-foreground sm:text-neutral-1000 flex min-w-0 items-center gap-1 text-xs sm:gap-3 sm:text-sm">
						<span className="sm:bg-secondary-700 shrink-0 tabular-nums sm:rounded-full sm:px-4 sm:py-0.5 sm:text-xs sm:text-white">
							{unit} {data.completedSubtests + 1} dari {data.totalSubtests}
						</span>
						<span aria-hidden className="sm:hidden">
							·
						</span>
						<span className="truncate">{data.currentSubtest.name}</span>
					</div>
				</>
			)}
		</div>
	);
}
