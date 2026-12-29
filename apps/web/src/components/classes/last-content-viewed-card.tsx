import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Typography } from "@/components/ui/typography";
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
	const subjectIdParam = (subjectIdProp ?? 0).toString();
	const subjectLabel = shortNameProp ?? String(subjectIdProp ?? "");

	const params = {
		subjectId: subjectIdParam,
		contentId: item.id.toString(),
	};

	return (
		<Card variant="panel" className="relative">
			<div className="flex flex-row justify-between gap-3 sm:items-start">
				<div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
					<IndexMarker variant="box-responsive">{index + 1}</IndexMarker>

					<div className="min-w-0 self-center">
						<Typography variant="section" weight="bold" as="p" className="wrap-anywhere">
							{item.title}
						</Typography>
					</div>
				</div>

				<div className="flex shrink-0 items-start gap-2 sm:flex-col sm:items-end">
					{subjectLabel && (
						<span
							title={subjectLabel}
							className="text-muted-foreground max-w-24 truncate text-xs uppercase sm:max-w-48"
						>
							{subjectLabel}
						</span>
					)}
				</div>
			</div>

			<ContentActionLinks item={item} basePath="/classes" params={params} search={{ from: "dashboard" }} />
		</Card>
	);
}
