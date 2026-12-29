import type { CSSProperties } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_PLAN_COUNT = 3;

export function PlanTableSkeleton() {
	const gridStyle: CSSProperties & Record<"--plan-count", number> = { "--plan-count": SKELETON_PLAN_COUNT };

	return (
		<Card variant="flush">
			<div className="overflow-x-auto overscroll-x-contain">
				<div className="grid-cols-plan grid" style={gridStyle}>
					<div className="flex flex-col border-b px-4 py-3">
						<div className="flex h-5.25 items-center">
							<Skeleton className="h-4 w-14" />
						</div>
					</div>
					{[1, 2, 3].map((planIndex) => (
						<div
							key={planIndex}
							className={`flex flex-col gap-0.5 border-b border-l px-4 py-3 ${planIndex === 1 ? "border-t-2 border-t-transparent" : ""}`}
						>
							<div className="flex h-5.25 items-center">
								<Skeleton className="h-4 w-20" />
							</div>
							<div className="flex h-7 items-center">
								<Skeleton className="h-5.5 w-28 max-w-full" />
							</div>
							<div className="flex h-4 items-center">
								<Skeleton className="h-3 w-32 max-w-full" />
							</div>
							<div className="mt-auto pt-2">
								<Skeleton className="h-9 w-full" />
							</div>
						</div>
					))}

					<div className="bg-muted/40 col-span-full border-b px-4 py-2">
						<div className="flex h-5 items-center">
							<Skeleton className="h-4 w-36" />
						</div>
					</div>

					{[1, 2, 3, 4, 5].map((row, rowIndex) => (
						<div key={row} className="contents">
							<div className={`flex items-center px-4 py-2 ${rowIndex < 4 ? "border-b" : ""}`}>
								<div className="flex h-5 items-center">
									<Skeleton className="h-3.5 w-28 max-w-full" />
								</div>
							</div>
							{[1, 2, 3].map((col) => (
								<div
									key={col}
									className={`flex items-center justify-center border-l px-4 py-2 ${rowIndex < 4 ? "border-b" : ""}`}
								>
									<Skeleton className="size-3.5" />
								</div>
							))}
						</div>
					))}
				</div>
			</div>

			<div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
				<div className="flex min-w-0 flex-col gap-0.5">
					<div className="flex h-5 items-center">
						<Skeleton className="h-4 w-36" />
					</div>
					<div className="flex h-4 items-center">
						<Skeleton className="h-3 w-64 max-w-full" />
					</div>
				</div>
				<Skeleton className="h-9 w-full shrink-0 sm:w-72" />
			</div>
		</Card>
	);
}
