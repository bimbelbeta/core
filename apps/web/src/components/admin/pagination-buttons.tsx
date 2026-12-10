import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export type PaginationButtonsProps = {
	pageInfo?: { hasNextPage?: boolean; hasPreviousPage?: boolean; totalCount?: number } | null;
	onPrevious: () => void;
	onNext: () => void;
};

export function PaginationButtons({ pageInfo, onPrevious, onNext }: PaginationButtonsProps) {
	if (!pageInfo) return null;
	return (
		<div className="flex items-center justify-end gap-3">
			{pageInfo.totalCount !== undefined && (
				<p className="text-muted-foreground mr-auto text-xs">Total {pageInfo.totalCount}</p>
			)}
			<nav aria-label="Navigasi halaman" className="flex items-center gap-2">
				<Button variant="outline" size="xs" disabled={!pageInfo.hasPreviousPage} onClick={onPrevious}>
					<CaretLeftIcon className="size-3.5" />
					Sebelumnya
				</Button>
				<Button variant="outline" size="xs" disabled={!pageInfo.hasNextPage} onClick={onNext}>
					Berikutnya
					<CaretRightIcon className="size-3.5" />
				</Button>
			</nav>
		</div>
	);
}
