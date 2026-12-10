import { canAccessContent } from "@bimbelbeta/contract/common/feature-flags";
import {
	BookIcon,
	CaretRightIcon,
	FileIcon,
	LockIcon,
	PencilSimpleIcon,
	TrashIcon,
	VideoCameraIcon,
} from "@phosphor-icons/react";
import { Link, useParams } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SortableHandle } from "@/components/ui/sortable-list";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { cn } from "@/lib/utils";
import type { ContentActionItem, ContentListItem } from "./classes-types";

const CONTENT_ACTIONS = [
	{
		key: "video",
		label: "Video Materi",
		icon: VideoCameraIcon,
		enabled: (i: ContentActionItem) => i.hasVideo,
		desktopClassName: (cardCompleted: boolean) => (cardCompleted ? "sm:bg-white" : "sm:bg-secondary-100"),
	},
	{
		key: "notes",
		label: "Catatan Materi",
		icon: BookIcon,
		enabled: (i: ContentActionItem) => i.hasNote,
		desktopClassName: () => "sm:bg-tertiary-500 sm:text-white",
	},
	{
		key: "latihan-soal",
		label: "Quiz",
		icon: FileIcon,
		enabled: (i: ContentActionItem) => i.hasPracticeQuestions,
		desktopClassName: (cardCompleted: boolean) => (cardCompleted ? "sm:bg-white" : "sm:bg-primary-100"),
	},
] as const;

export function ContentCard({
	item,
	index,
	onEdit,
	onDelete,
	completed,
	sortable,
	userIsPremium,
	userRole,
	subtestOrder,
}: {
	item: ContentListItem;
	index: number;
	onEdit?: () => void;
	onDelete?: () => void;
	completed?: boolean;
	sortable?: boolean;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
}) {
	const isAdmin = useIsAdmin();
	const { subjectId } = useParams({ from: "/_authenticated/classes/$subjectId/" });
	const basePath = isAdmin ? "/admin/classes" : "/classes";
	// Use canAccessContent to determine if this content is premium locked
	// item.order is = content order (1-based), subtestOrder is = subtest order
	const isPremiumContent =
		!isAdmin && !canAccessContent(userIsPremium ?? false, userRole, subtestOrder ?? 1, item.order);

	const params = {
		subjectId,
		contentId: item.id.toString(),
	};

	const showCompleted = !isAdmin && Boolean(completed) && !isPremiumContent;

	return (
		<Card
			variant="content"
			tone={showCompleted ? "secondary" : "default"}
			className={cn("relative", isPremiumContent && "overflow-hidden")}
		>
			{isPremiumContent && <PremiumLockOverlay />}

			<ContentCardHeader
				title={item.title}
				index={index}
				isAdmin={isAdmin}
				sortable={sortable}
				onEdit={onEdit}
				onDelete={onDelete}
			/>

			<ContentActionLinks
				item={item}
				basePath={basePath}
				params={params}
				isPremiumContent={isPremiumContent}
				cardCompleted={showCompleted}
			/>
		</Card>
	);
}

function ContentCardHeader({
	title,
	index,
	isAdmin,
	sortable,
	onEdit,
	onDelete,
}: {
	title: string;
	index: number;
	isAdmin: boolean;
	sortable?: boolean;
	onEdit?: () => void;
	onDelete?: () => void;
}) {
	return (
		<div className="flex flex-row justify-between gap-3 sm:items-start">
			<div className="flex min-w-0 flex-1 items-start gap-3">
				{isAdmin && sortable && <SortableHandle className="mt-0.5" />}
				<div className="text-neutral-1000 flex h-7 w-8 shrink-0 items-center justify-center rounded-sm border border-neutral-300 bg-white text-xs font-bold tabular-nums sm:h-11 sm:w-13 sm:text-xl">
					{index + 1}
				</div>

				<div className="flex min-w-0 self-center pl-2 sm:pl-5">
					<Typography variant="subtitle2" weight="bold" as="p">
						{title}
					</Typography>
				</div>
			</div>

			{isAdmin && <ContentCardAdminActions title={title} onEdit={onEdit} onDelete={onDelete} />}
		</div>
	);
}

export function ContentActionLinks({
	item,
	basePath,
	params,
	isPremiumContent = false,
	cardCompleted = false,
}: {
	item: ContentActionItem;
	basePath: "/admin/classes" | "/classes";
	params: { subjectId: string; contentId: string };
	isPremiumContent?: boolean;
	cardCompleted?: boolean;
}) {
	return (
		<div className="flex gap-3.5 overflow-x-auto sm:gap-5">
			{CONTENT_ACTIONS.filter(({ enabled }) => enabled(item)).map(({ key, label, icon: Icon, desktopClassName }) => (
				<Link
					key={key}
					to={`${basePath}/$subjectId/$contentId/${key}`}
					params={params}
					className={cn(
						"text-neutral-1000 flex h-11 min-w-33 shrink-0 items-center gap-2.5 rounded-sm border border-neutral-300 bg-white px-4 text-xs transition-transform duration-150 ease-(--ease-out) active:scale-97 sm:min-w-46 sm:border-transparent sm:px-4.5",
						desktopClassName(cardCompleted),
						isPremiumContent && "pointer-events-none opacity-60",
					)}
				>
					<Icon className="size-4.5" />
					<span className="whitespace-nowrap">{label}</span>
					<CaretRightIcon className="ml-auto size-5" weight="bold" />
				</Link>
			))}
		</div>
	);
}

function PremiumLockOverlay() {
	return (
		<>
			<div className="pointer-events-none absolute inset-0 z-10 bg-black/10 backdrop-blur-xs" />
			<div className="absolute top-2 right-2 z-20 sm:top-3 sm:right-3">
				<div className="flex items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-1 backdrop-blur-sm">
					<LockIcon className="size-4 text-white" weight="fill" />
					<span className="text-xs font-semibold text-white">Premium</span>
				</div>
			</div>
		</>
	);
}

function ContentCardAdminActions({
	title,
	onEdit,
	onDelete,
}: {
	title: string;
	onEdit?: () => void;
	onDelete?: () => void;
}) {
	if (!onEdit && !onDelete) return null;

	return (
		<div className="flex shrink-0 items-start gap-2 sm:flex-col sm:items-end">
			<div className="flex items-center gap-1">
				{onEdit && (
					<Button type="button" variant="ghost" size="icon-xs" aria-label={`Edit ${title}`} onClick={onEdit}>
						<PencilSimpleIcon className="size-4 lg:size-5" />
					</Button>
				)}

				{onDelete && (
					<Button
						type="button"
						variant="ghost-destructive"
						size="icon-xs"
						aria-label={`Hapus ${title}`}
						onClick={onDelete}
					>
						<TrashIcon className="size-4 lg:size-5" />
					</Button>
				)}
			</div>
		</div>
	);
}
