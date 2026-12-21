import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import type { ContentListItem } from "./classes-types";
import { ContentCard } from "./content-card";

export function isContentCompleted(item: ContentListItem): boolean {
	const checks: boolean[] = [];
	if (item.hasVideo) checks.push(item.videoCompleted === true);
	if (item.hasNote) checks.push(item.noteCompleted === true);
	if (item.hasPracticeQuestions) checks.push(item.practiceQuestionsCompleted === true);
	return checks.length > 0 && checks.every(Boolean);
}

interface ContentListProps {
	title?: string;
	items?: ContentListItem[];
	category?: SubjectCategory;
	isLoading?: boolean;
	error?: string;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
	searchQuery?: string;
	showCount?: boolean;
	hasMore?: boolean;
	onLoadMore?: () => void;
}

export function ContentList({
	title,
	items,
	category,
	isLoading,
	error,
	userIsPremium,
	userRole,
	subtestOrder,
	searchQuery,
	showCount,
	hasMore,
	onLoadMore,
}: ContentListProps) {
	return (
		<div>
			<div className="flex items-center justify-between">
				{title && (
					<Typography variant="subtitle2" as="h3">
						{title}
					</Typography>
				)}
				{isLoading && !title && <Typography variant="caption">Memuat...</Typography>}
			</div>

			{showCount && searchQuery && items !== undefined && (
				<Typography variant="body" tone="muted" className="mb-4">
					{items.length} hasil untuk "{searchQuery}"
				</Typography>
			)}

			{error && (
				<Typography variant="body" tone="destructive">
					{error}
				</Typography>
			)}

			{!items || items.length === 0 ? (
				!isLoading && !error ? (
					<EmptyState title="Belum ada materi" desc="Materi untuk kelas ini akan muncul di sini setelah tersedia." />
				) : null
			) : (
				<div className="space-y-2">
					{items.map((item, index) => (
						<ContentCard
							key={item.id}
							item={item}
							index={index}
							category={category}
							completed={isContentCompleted(item)}
							userIsPremium={userIsPremium}
							userRole={userRole}
							subtestOrder={subtestOrder}
						/>
					))}
				</div>
			)}

			{hasMore && onLoadMore && (
				<div className="flex justify-center pt-4">
					<Button type="button" variant="outline" onClick={onLoadMore}>
						Muat lebih banyak
					</Button>
				</div>
			)}
		</div>
	);
}
