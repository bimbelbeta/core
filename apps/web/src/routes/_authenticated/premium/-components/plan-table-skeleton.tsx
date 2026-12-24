import type { CSSProperties } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_PLAN_COUNT = 3;

export function PlanTableSkeleton() {
	const gridStyle: CSSProperties & Record<"--plan-count", number> = { "--plan-count": SKELETON_PLAN_COUNT };

	return (
		<Card variant="flush">
			<div className="overflow-x-auto">
				<div className="grid-cols-plan grid" style={gridStyle}>
					<div className="flex flex-col border-b px-4 py-3">
						<Skeleton className="h-5 w-14" />
					</div>
					{[1, 2, 3].map((planIndex) => (
						<div key={planIndex} className="flex flex-col gap-1.5 border-b border-l px-4 py-3">
							<Skeleton className="h-5 w-20" />
							<Skeleton className="h-6 w-28 max-w-full" />
							<Skeleton className="h-4 w-32 max-w-full" />
							<Skeleton className="mt-2 h-8 w-full" />
						</div>
					))}

					<div className="bg-muted/40 col-span-full border-b px-4 py-2">
						<Skeleton className="h-5 w-36" />
					</div>

					{[1, 2, 3, 4, 5].map((row, rowIndex) => (
						<div key={row} className="contents">
							<div className={`flex items-center px-4 py-2 ${rowIndex < 4 ? "border-b" : ""}`}>
								<Skeleton className="h-4 w-28 max-w-full" />
							</div>
							{[1, 2, 3].map((col) => (
								<div
									key={col}
									className={`flex items-center justify-center border-l px-4 py-2 ${rowIndex < 4 ? "border-b" : ""}`}
								>
									<Skeleton className="size-4" />
								</div>
							))}
						</div>
					))}
				</div>
			</div>

			<div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
				<div className="space-y-1.5">
					<Skeleton className="h-5 w-36" />
					<Skeleton className="h-4 w-64" />
				</div>
				<Skeleton className="h-9 w-full shrink-0 sm:w-72" />
			</div>
		</Card>
	);
}
