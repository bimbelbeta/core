import { PlusIcon } from "@phosphor-icons/react";
import { Reorder } from "motion/react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import type { ContentFilter, ContentListItem } from "./classes-types";
import { ContentCard } from "./content-card";
import { ReorderableContentCard } from "./reorderable-content-card";
import { useDebouncedReorder } from "./use-debounced-reorder";

function isContentCompleted(item: ContentListItem): boolean {
	const checks: boolean[] = [];
	if (item.hasVideo) checks.push(item.videoCompleted === true);
	if (item.hasNote) checks.push(item.noteCompleted === true);
	if (item.hasPracticeQuestions) checks.push(item.practiceQuestionsCompleted === true);
	return checks.length > 0 && checks.every(Boolean);
}

interface ContentListProps {
	title?: string;
	items?: ContentListItem[];
	isLoading?: boolean;
	error?: string;
	onCreate?: () => void;
	onEdit?: (item: ContentListItem) => void;
	onDelete?: (item: ContentListItem) => void;
	onReorder?: (newItems: ContentListItem[]) => void;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
	searchQuery?: string;
	showCount?: boolean;
	hasMore?: boolean;
	onLoadMore?: () => void;
	activeFilter?: ContentFilter;
}

export function ContentList({
	title,
	items,
	isLoading,
	error,
	onCreate,
	onEdit,
	onDelete,
	onReorder,
	userIsPremium,
	userRole,
	subtestOrder,
	searchQuery,
	showCount,
	hasMore,
	onLoadMore,
	activeFilter,
}: ContentListProps) {
	const isAdmin = useIsAdmin();
	const { localItems, handleReorder } = useDebouncedReorder(items, onReorder);
	const canReorder = Boolean(isAdmin && onReorder && activeFilter !== "all");
	const canCreate = Boolean(isAdmin && onCreate && activeFilter !== "all");

	return (
		<div>
			<ContentListHeader
				title={title}
				canCreate={canCreate}
				onCreate={onCreate}
				isLoading={isLoading}
				showCount={showCount}
				searchQuery={searchQuery}
				itemCount={items?.length}
				error={error}
			/>

			<ContentListBody
				items={localItems}
				isLoading={isLoading}
				error={error}
				canReorder={canReorder}
				onReorder={handleReorder}
				onEdit={onEdit}
				onDelete={onDelete}
				userIsPremium={userIsPremium}
				userRole={userRole}
				subtestOrder={subtestOrder}
			/>

			{hasMore && onLoadMore && (
				<div className="flex justify-center pt-4">
					<Button type="button" variant="outline" onClick={onLoadMore}>
						Muat Lebih Banyak
					</Button>
				</div>
			)}
		</div>
	);
}

function ContentListHeader({
	title,
	canCreate,
	onCreate,
	isLoading,
	showCount,
	searchQuery,
	itemCount,
	error,
}: {
	title?: string;
	canCreate: boolean;
	onCreate?: () => void;
	isLoading?: boolean;
	showCount?: boolean;
	searchQuery?: string;
	itemCount?: number;
	error?: string;
}) {
	return (
		<>
			<div className="flex items-center justify-between">
				{title && (
					<Typography variant="subtitle2" as="h3">
						{title}
					</Typography>
				)}
				{canCreate && (
					<Button type="button" variant="destructive" size="sm" onClick={onCreate} className="mb-4">
						<PlusIcon size={16} className="mr-2" weight="bold" />
						Tambah Konten
					</Button>
				)}
				{isLoading && !title && <Typography variant="caption">Memuat...</Typography>}
			</div>

			{showCount && searchQuery && itemCount !== undefined && (
				<Typography variant="body" tone="muted" className="mb-4">
					{itemCount} hasil untuk "{searchQuery}"
				</Typography>
			)}

			{error && (
				<Typography variant="body" tone="destructive">
					{error}
				</Typography>
			)}
		</>
	);
}

function ContentListBody({
	items,
	isLoading,
	error,
	canReorder,
	onReorder,
	onEdit,
	onDelete,
	userIsPremium,
	userRole,
	subtestOrder,
}: {
	items?: ContentListItem[];
	isLoading?: boolean;
	error?: string;
	canReorder: boolean;
	onReorder: (newItems: ContentListItem[]) => void;
	onEdit?: (item: ContentListItem) => void;
	onDelete?: (item: ContentListItem) => void;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
}) {
	if (!items || items.length === 0) {
		return !isLoading && !error ? <EmptyState /> : null;
	}

	return (
		<ContentListItems
			items={items}
			canReorder={canReorder}
			onReorder={onReorder}
			onEdit={onEdit}
			onDelete={onDelete}
			userIsPremium={userIsPremium}
			userRole={userRole}
			subtestOrder={subtestOrder}
		/>
	);
}

function ContentListItems({
	items,
	canReorder,
	onReorder,
	onEdit,
	onDelete,
	userIsPremium,
	userRole,
	subtestOrder,
}: {
	items: ContentListItem[];
	canReorder: boolean;
	onReorder: (newItems: ContentListItem[]) => void;
	onEdit?: (item: ContentListItem) => void;
	onDelete?: (item: ContentListItem) => void;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
}) {
	if (canReorder) {
		return (
			<Reorder.Group as="div" axis="y" values={items} onReorder={onReorder} className="space-y-2">
				{items.map((item, index) => (
					<ReorderableContentCard
						key={item.id}
						item={item}
						index={index}
						onEdit={onEdit ? () => onEdit(item) : undefined}
						onDelete={onDelete ? () => onDelete(item) : undefined}
					/>
				))}
			</Reorder.Group>
		);
	}

	return (
		<div className="space-y-2">
			{items.map((item, index) => (
				<ContentCard
					key={item.id}
					item={item}
					index={index}
					completed={isContentCompleted(item)}
					onEdit={onEdit ? () => onEdit(item) : undefined}
					onDelete={onDelete ? () => onDelete(item) : undefined}
					userIsPremium={userIsPremium}
					userRole={userRole}
					subtestOrder={subtestOrder}
				/>
			))}
		</div>
	);
}
