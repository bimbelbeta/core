import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { isContentCompleted } from "./classes-constants";
import type { ContentListItem } from "./classes-types";
import { ContentCard } from "./content-card";

interface ContentListProps {
	title?: string;
	items?: ContentListItem[];
	category?: SubjectCategory;
	isLoading?: boolean;
	userIsPremium?: boolean;
	userRole?: string;
	subtestOrder?: number;
	searchQuery?: string;
	showCount?: boolean;
	hasMore?: boolean;
	isLoadingMore?: boolean;
	onLoadMore?: () => void;
}

export function ContentList({
	title,
	items,
	category,
	isLoading,
	userIsPremium,
	userRole,
	subtestOrder,
	searchQuery,
	showCount,
	hasMore,
	isLoadingMore,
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

			{!items || items.length === 0 ? (
				!isLoading ? (
					<Card variant="section">
						<EmptyState title="Belum ada materi" desc="Materi untuk kelas ini akan muncul di sini setelah tersedia." />
					</Card>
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
					<Button type="button" variant="outline" isPending={isLoadingMore} onClick={onLoadMore}>
						Muat lebih banyak
					</Button>
				</div>
			)}
		</div>
	);
}
