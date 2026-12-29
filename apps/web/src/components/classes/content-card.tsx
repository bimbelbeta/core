import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { canAccessContent } from "@bimbelbeta/contract/common/feature-flags";
import { BookIcon, CaretRightIcon, FileIcon, LockIcon, VideoCameraIcon } from "@phosphor-icons/react";
import { Link, useParams } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import type { ContentActionItem, ContentListItem } from "./classes-types";

const CONTENT_ACTIONS = [
	{
		key: "video",
		label: "Video materi",
		icon: VideoCameraIcon,
		enabled: (item: ContentActionItem) => item.hasVideo,
		desktopClassName: (cardCompleted: boolean) => (cardCompleted ? "sm:bg-white" : "sm:bg-secondary-100"),
	},
	{
		key: "notes",
		label: "Catatan materi",
		icon: BookIcon,
		enabled: (item: ContentActionItem) => item.hasNote,
		desktopClassName: () => "sm:bg-tertiary-500 sm:text-white",
	},
	{
		key: "latihan-soal",
		label: "Latihan soal",
		icon: FileIcon,
		enabled: (item: ContentActionItem) => item.hasPracticeQuestions,
		desktopClassName: (cardCompleted: boolean) => (cardCompleted ? "sm:bg-white" : "sm:bg-primary-100"),
	},
] as const;

export function ContentCard({
	item,
	index,
	category,
	completed,
	userIsPremium,
	userRole,
	subtestOrder,
}: {
	item: ContentListItem;
	index: number;
	category?: SubjectCategory;
	completed?: boolean;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
}) {
	const { subjectId } = useParams({ from: "/_authenticated/classes/$subjectId/" });
	const isPremiumContent = !canAccessContent(userIsPremium ?? false, userRole, subtestOrder ?? 1, item.order);

	const params = {
		subjectId,
		contentId: item.id.toString(),
	};
	const linkSearch = category ? { category } : undefined;

	const showCompleted = Boolean(completed) && !isPremiumContent;

	return (
		<Card
			variant="panel"
			tone={showCompleted ? "secondary" : "default"}
			className={cn("relative", isPremiumContent && "overflow-hidden")}
		>
			{isPremiumContent && <div className="pointer-events-none absolute inset-0 z-10 bg-black/10 backdrop-blur-xs" />}

			<div className="flex flex-row items-start justify-between gap-3">
				<div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
					<IndexMarker variant="box-responsive">{index + 1}</IndexMarker>

					<div className="flex min-w-0 self-center">
						<Typography variant="section" weight="bold" as="p" className="min-w-0 wrap-anywhere">
							{item.title}
						</Typography>
					</div>
				</div>
				{isPremiumContent && <PremiumLockBadge title={item.title} />}
			</div>

			<ContentActionLinks
				item={item}
				basePath="/classes"
				params={params}
				search={linkSearch}
				isPremiumContent={isPremiumContent}
				cardCompleted={showCompleted}
			/>
		</Card>
	);
}

export function ContentActionLinks({
	item,
	basePath,
	params,
	search,
	isPremiumContent = false,
	cardCompleted = false,
}: {
	item: ContentActionItem;
	basePath: "/admin/classes" | "/classes";
	params: { subjectId: string; contentId: string };
	search?: { from?: "dashboard"; category?: SubjectCategory };
	isPremiumContent?: boolean;
	cardCompleted?: boolean;
}) {
	return (
		<div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
			{CONTENT_ACTIONS.flatMap(({ key, label, enabled, icon: Icon, desktopClassName }) => {
				if (!enabled(item)) return [];
				return (
					<Link
						key={key}
						to={`${basePath}/$subjectId/$contentId/${key}`}
						params={params}
						search={basePath === "/classes" ? search : undefined}
						tabIndex={isPremiumContent ? -1 : undefined}
						aria-disabled={isPremiumContent || undefined}
						className={cn(
							"text-neutral-1000 border-input focus-visible:ring-ring flex h-11 min-w-0 items-center gap-2 rounded-md border bg-white px-3 text-xs transition-transform duration-150 ease-(--ease-out) last:odd:col-span-2 focus-visible:ring-2 focus-visible:outline-none active:scale-97 sm:min-w-46 sm:shrink-0 sm:gap-2.5 sm:border-transparent sm:px-4",
							desktopClassName(cardCompleted),
							isPremiumContent && "pointer-events-none opacity-60",
						)}
					>
						<Icon className="size-4.5 shrink-0" />
						<span className="truncate whitespace-nowrap">{label}</span>
						<CaretRightIcon className="ml-auto size-4 shrink-0 max-sm:hidden" weight="bold" />
					</Link>
				);
			})}
		</div>
	);
}

function PremiumLockBadge({ title }: { title: string }) {
	return (
		<Link
			to="/premium"
			aria-label={`Upgrade ke Premium untuk membuka ${title}`}
			className="transition-press focus-visible:ring-ring relative z-20 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm duration-150 ease-(--ease-out) hover:bg-black focus-visible:ring-2 focus-visible:outline-none active:scale-95"
		>
			<LockIcon className="size-3.5 text-white" weight="fill" />
			<span>Premium</span>
		</Link>
	);
}

export function ContentCardSkeleton({ index }: { index: number }) {
	return (
		<Card variant="panel" aria-hidden>
			<div className="flex min-w-0 items-start gap-3 sm:gap-4">
				<IndexMarker variant="box-responsive">{index + 1}</IndexMarker>
				<div className="flex h-8 min-w-0 flex-1 items-center sm:h-10">
					<Skeleton className="h-5 w-64 max-w-full" />
				</div>
			</div>

			<div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
				<Skeleton className="h-11 sm:w-46" />
				<Skeleton className="h-11 sm:w-46" />
				<Skeleton className="col-span-2 h-11 sm:w-46" />
			</div>
		</Card>
	);
}
