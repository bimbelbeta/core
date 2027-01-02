import { FileTextIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import type { ContentListItem } from "@/components/classes/classes-types";
import { prefetchYouTubePlayer } from "@/components/shared/prefetch-youtube-player";
import { prefetchTiptapEditor } from "@/components/tiptap/prefetch-tiptap-editor";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemHeader, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { Typography } from "@/components/ui/typography";

const CONTENT_LINKS = [
	{
		key: "video",
		label: "Video",
		enabled: (item: ContentListItem) => item.hasVideo,
		completed: (item: ContentListItem) => item.videoCompleted,
	},
	{
		key: "notes",
		label: "Catatan",
		enabled: (item: ContentListItem) => item.hasNote,
		completed: (item: ContentListItem) => item.noteCompleted,
	},
	{
		key: "latihan-soal",
		label: "Latihan soal",
		enabled: (item: ContentListItem) => item.hasPracticeQuestions,
		completed: (item: ContentListItem) => item.practiceQuestionsCompleted,
	},
] as const;

export function ContentRowSkeleton({ index }: { index: number }) {
	return (
		<Item variant="outline" size="sm" aria-hidden>
			<span className="bg-muted size-8 shrink-0 rounded-sm border" />
			<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">
				{index + 1}
			</span>
			<ItemContent className="min-w-0">
				<ItemHeader className="justify-start">
					<Skeleton className="h-4 w-56 max-w-full" />
				</ItemHeader>
				<div className="flex flex-wrap items-center gap-1.5">
					<Skeleton className="h-5 w-12" />
					<Skeleton className="h-5 w-14" />
				</div>
			</ItemContent>
		</Item>
	);
}

function ContentRow({
	item,
	index,
	subjectId,
	canReorder,
	onEdit,
	onDelete,
}: {
	item: ContentListItem;
	index: number;
	subjectId: number;
	canReorder: boolean;
	onEdit?: (item: ContentListItem) => void;
	onDelete?: (item: ContentListItem) => void;
}) {
	const params = { subjectId: subjectId.toString(), contentId: item.id.toString() };
	const firstLinkKey = CONTENT_LINKS.find(({ enabled }) => enabled(item))?.key ?? "video";
	const prefetchContentEditor = (key: (typeof CONTENT_LINKS)[number]["key"]) => {
		if (key === "notes") {
			prefetchTiptapEditor();
		} else if (key === "video") {
			prefetchTiptapEditor();
			prefetchYouTubePlayer();
		}
	};

	return (
		<Item variant="outline" size="sm" className="relative">
			{canReorder && <SortableHandle variant="boxed" className="relative z-10" />}
			<span className="text-muted-foreground w-6 shrink-0 text-center text-sm font-medium tabular-nums">
				{index + 1}
			</span>
			<ItemContent className="min-w-0">
				<ItemHeader className="justify-start">
					<ItemTitle className="min-w-0 flex-1">
						<Link
							to={`/admin/classes/$subjectId/$contentId/${firstLinkKey}`}
							params={params}
							onMouseEnter={() => prefetchContentEditor(firstLinkKey)}
							onFocus={() => prefetchContentEditor(firstLinkKey)}
							className={tableRowLinkClass}
						>
							{item.title}
						</Link>
					</ItemTitle>
				</ItemHeader>
				<div className="flex flex-wrap items-center gap-1.5">
					{CONTENT_LINKS.flatMap(({ key, label, enabled, completed }) => {
						if (!enabled(item)) return [];
						return (
							<Badge
								key={key}
								variant={completed(item) ? "success" : "outline"}
								className="relative z-10"
								render={
									<Link
										to={`/admin/classes/$subjectId/$contentId/${key}`}
										params={params}
										onMouseEnter={() => prefetchContentEditor(key)}
										onFocus={() => prefetchContentEditor(key)}
									/>
								}
							>
								{label}
							</Badge>
						);
					})}
				</div>
			</ItemContent>
			<ItemActions className="relative z-10 shrink-0">
				<AdminRowActions label={`Aksi untuk ${item.title}`}>
					<DropdownMenuItem onSelect={() => onEdit?.(item)}>
						<PencilSimpleIcon className="size-4" /> Edit judul
					</DropdownMenuItem>
					<AdminRowDeleteItem onSelect={() => onDelete?.(item)}>Hapus konten</AdminRowDeleteItem>
				</AdminRowActions>
			</ItemActions>
		</Item>
	);
}

export function ContentsList({
	items,
	isPending,
	subjectId,
	searchQuery,
	showCount,
	onEdit,
	onDelete,
	onReorder,
}: {
	items: ContentListItem[];
	isPending?: boolean;
	subjectId: number;
	searchQuery?: string;
	showCount?: boolean;
	onEdit?: (item: ContentListItem) => void;
	onDelete?: (item: ContentListItem) => void;
	onReorder?: (items: ContentListItem[]) => void;
}) {
	if (isPending) {
		return (
			<div className="flex flex-col gap-2">
				{Array.from({ length: 5 }).map((_, i) => (
					// eslint-disable-next-line react/no-array-index-key -- skeleton items
					<ContentRowSkeleton key={i.toString()} index={i} />
				))}
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{showCount && searchQuery && (
				<Typography variant="body" tone="muted" tabularNums>
					{items.length} hasil untuk "{searchQuery}"
				</Typography>
			)}

			{(!items || items.length === 0) && (
				<Card variant="flush">
					<Empty className="min-h-48">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<FileTextIcon />
							</EmptyMedia>
							<EmptyTitle>{searchQuery ? "Tidak ada hasil" : "Belum ada konten"}</EmptyTitle>
							<EmptyDescription>
								{searchQuery
									? `Tidak ada konten yang cocok dengan "${searchQuery}".`
									: "Tambahkan konten untuk kelas ini."}
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				</Card>
			)}

			{items.length > 0 && (
				<SortableList
					items={items}
					getKey={(item) => item.id.toString()}
					getLabel={(item) => item.title}
					onReorder={onReorder}
				>
					{(item, index) => (
						<ContentRow
							item={item}
							index={index}
							subjectId={subjectId}
							canReorder={!searchQuery}
							onEdit={onEdit}
							onDelete={onDelete}
						/>
					)}
				</SortableList>
			)}
		</div>
	);
}
