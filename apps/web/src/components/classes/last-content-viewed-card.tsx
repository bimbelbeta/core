import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import type { LastContentViewedItem } from "./classes-types";
import { ContentActionLinks } from "./content-card";

export function LastContentViewedCard({
	item,
	index,
	shortName: shortNameProp,
	subjectId: subjectIdProp,
}: {
	item: LastContentViewedItem;
	index: number;
	shortName?: string;
	subjectId?: number;
}) {
	const isAdmin = useIsAdmin();
	const basePath = isAdmin ? "/admin/classes" : "/classes";
	const subjectIdParam = (subjectIdProp ?? 0).toString();
	const subjectLabel = shortNameProp ?? String(subjectIdProp ?? "");

	const params = {
		subjectId: subjectIdParam,
		contentId: item.id.toString(),
	};

	return (
		<Card variant="panel" className="relative">
			<div className="flex flex-row justify-between gap-3 sm:items-start">
				<div className="flex min-w-0 flex-1 items-start gap-3">
					<div className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums shadow-sm sm:size-9">
						{index + 1}
					</div>

					<Typography variant="subtitle4" as="p" className="mr-7 min-w-0 wrap-anywhere">
						{item.title}
					</Typography>
				</div>

				<div className="flex shrink-0 items-start gap-2 sm:flex-col sm:items-end">
					{subjectLabel && (
						<span className="text-muted-foreground text-xs whitespace-nowrap uppercase">{subjectLabel}</span>
					)}
				</div>
			</div>

			<ContentActionLinks item={item} basePath={basePath} params={params} />
		</Card>
	);
}
