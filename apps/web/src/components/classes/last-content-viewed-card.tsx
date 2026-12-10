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
		<Card variant="content" className="relative">
			<div className="flex flex-row justify-between gap-3 sm:items-start">
				<div className="flex min-w-0 flex-1 items-start gap-3">
					<div className="text-neutral-1000 flex h-7 w-8 shrink-0 items-center justify-center rounded-sm border border-neutral-300 bg-white text-xs font-bold tabular-nums sm:h-11 sm:w-13 sm:text-xl">
						{index + 1}
					</div>

					<div className="flex min-w-0 self-center pl-2 sm:pl-5">
						<Typography variant="subtitle2" weight="bold" as="p">
							{item.title}
						</Typography>
					</div>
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
