import { canAccessContent } from "@bimbelbeta/contract/common/feature-flags";
import {
	CaretRightIcon,
	CheckCircleIcon,
	DotsNineIcon,
	LockIcon,
	NoteIcon,
	PencilSimpleIcon,
	PlayCircleIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import { Link, useParams } from "@tanstack/react-router";
import type { useDragControls } from "motion/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { cn } from "@/lib/utils";
import type { ContentActionItem, ContentListItem } from "./classes-types";

const CONTENT_ACTIONS = [
	{
		key: "video",
		completed: (i: ContentActionItem) => i.videoCompleted,
		label: "Video Materi",
		icon: PlayCircleIcon,
		enabled: (i: ContentActionItem) => i.hasVideo,
		className: (completed?: boolean | null) =>
			completed ? "bg-neutral-100 text-neutral-1000 border-[0.5px] border-black" : "bg-secondary-100",
		width: "w-fit",
	},
	{
		key: "notes",
		completed: (i: ContentActionItem) => i.noteCompleted,
		label: "Catatan Materi",
		icon: NoteIcon,
		enabled: (i: ContentActionItem) => i.hasNote,
		className: (completed?: boolean | null) =>
			completed ? "bg-green-50 text-green-800" : "bg-tertiary-500 text-neutral-100",
		width: "w-fit",
	},
	{
		key: "latihan-soal",
		completed: (i: ContentActionItem) => i.practiceQuestionsCompleted,
		label: "Latihan Soal",
		icon: NoteIcon,
		enabled: (i: ContentActionItem) => i.hasPracticeQuestions,
		className: (completed?: boolean | null) =>
			completed ? "bg-green-50 text-green-800" : "bg-primary-100 text-neutral-1000",
		width: "w-fit",
	},
] as const;

export function ContentCard({
	item,
	index,
	onEdit,
	onDelete,
	completed,
	dragControls,
	userIsPremium,
	userRole,
	subtestOrder,
}: {
	item: ContentListItem;
	index: number;
	onEdit?: () => void;
	onDelete?: () => void;
	completed?: boolean;
	dragControls?: ReturnType<typeof useDragControls>;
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

	const showCompleted = !isAdmin && completed && !isPremiumContent;

	return (
		<Card
			variant="panel"
			tone={!isAdmin && completed ? "success" : "default"}
			className={cn("relative", isPremiumContent && "overflow-hidden")}
		>
			{isPremiumContent && <PremiumLockOverlay />}

			{showCompleted && (
				<div className="absolute top-2 right-2 sm:top-3 sm:right-3">
					<CheckCircleIcon className="size-5 text-green-800 sm:size-6" weight="fill" />
				</div>
			)}

			<ContentCardHeader
				title={item.title}
				index={index}
				completed={completed}
				isAdmin={isAdmin}
				dragControls={dragControls}
				onEdit={onEdit}
				onDelete={onDelete}
			/>

			<ContentActionLinks item={item} basePath={basePath} params={params} isPremiumContent={isPremiumContent} />
		</Card>
	);
}

function ContentCardHeader({
	title,
	index,
	completed,
	isAdmin,
	dragControls,
	onEdit,
	onDelete,
}: {
	title: string;
	index: number;
	completed?: boolean;
	isAdmin: boolean;
	dragControls?: ReturnType<typeof useDragControls>;
	onEdit?: () => void;
	onDelete?: () => void;
}) {
	return (
		<div className="flex flex-row justify-between gap-3 sm:items-start">
			<div className="flex min-w-0 flex-1 items-start gap-3">
				{isAdmin && dragControls && (
					<div
						className="text-muted-foreground hover:bg-muted mt-0.5 flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg active:cursor-grabbing"
						onPointerDown={(e) => dragControls.start(e)}
					>
						<DotsNineIcon className="size-6" weight="bold" />
					</div>
				)}
				<div
					className={cn(
						"text-primary flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums shadow-sm sm:size-9",
						completed ? "text-neutral-1000 bg-neutral-100" : "bg-primary/10",
					)}
				>
					{index + 1}
				</div>

				<div className="flex h-full min-w-0 items-center pt-0.5">
					<Typography variant="subtitle4" as="p" className="mr-7 min-w-0 wrap-anywhere">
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
}: {
	item: ContentActionItem;
	basePath: "/admin/classes" | "/classes";
	params: { subjectId: string; contentId: string };
	isPremiumContent?: boolean;
}) {
	return (
		<div className="mt-2 flex gap-2 overflow-x-auto sm:gap-3">
			{CONTENT_ACTIONS.filter(({ enabled }) => enabled(item)).map(
				({ key, label, icon: Icon, className, width, completed: getCompleted }) => {
					const actionCompleted = getCompleted(item);
					return (
						<Link
							key={key}
							to={`${basePath}/$subjectId/$contentId/${key}`}
							params={params}
							className={cn(
								"flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 transition-transform duration-150 ease-(--ease-out) active:scale-97 sm:gap-2 sm:px-4 sm:py-2.5",
								"w-full sm:w-auto",
								className(actionCompleted),
								width,
								isPremiumContent && "pointer-events-none opacity-60",
							)}
						>
							<Icon className="size-4 sm:size-4.5" weight="bold" />
							<span className="text-xs font-medium whitespace-nowrap sm:text-sm">{label}</span>
							<CaretRightIcon className="ml-auto size-4 sm:size-4.5" weight="bold" />
						</Link>
					);
				},
			)}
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
