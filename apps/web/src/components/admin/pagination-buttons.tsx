import type { PageInfo } from "@bimbelbeta/contract/common/pagination";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/formatter";
import { cn } from "@/lib/utils";

export type PaginationButtonsProps = {
	pageInfo?: Partial<Pick<PageInfo, "hasNextPage" | "hasPreviousPage" | "totalCount">> | null;
	onPrevious: () => void;
	onNext: () => void;
	align?: "end" | "center";
};

export function PaginationButtons({ pageInfo, onPrevious, onNext, align = "end" }: PaginationButtonsProps) {
	if (!pageInfo) return null;
	return (
		<div className={cn("flex items-center gap-3", align === "center" ? "justify-center" : "justify-end")}>
			{pageInfo.totalCount !== undefined && (
				<p className="text-muted-foreground mr-auto text-xs tabular-nums">Total {formatCount(pageInfo.totalCount)}</p>
			)}
			<nav aria-label="Navigasi halaman" className="flex items-center gap-2">
				<Button
					variant="outline"
					size={align === "center" ? "sm" : "xs"}
					disabled={!pageInfo.hasPreviousPage}
					onClick={onPrevious}
				>
					<CaretLeftIcon className="size-3.5" />
					Sebelumnya
				</Button>
				<Button
					variant="outline"
					size={align === "center" ? "sm" : "xs"}
					disabled={!pageInfo.hasNextPage}
					onClick={onNext}
				>
					Berikutnya
					<CaretRightIcon className="size-3.5" />
				</Button>
			</nav>
		</div>
	);
}
