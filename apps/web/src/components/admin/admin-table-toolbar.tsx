import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { cn } from "@/lib/utils";
import { PaginationButtons } from "./pagination-buttons";

interface AdminTableToolbarProps {
	searchValue: string;
	onSearchChange: (value: string) => void;
	onReset?: () => void;
	searchPlaceholder?: string;
	searchClassName?: string;
	children?: React.ReactNode;
	trailing?: React.ReactNode;
	className?: string;
}

export function AdminTableToolbar({
	searchValue,
	onSearchChange,
	onReset,
	searchPlaceholder = "Cari...",
	searchClassName,
	children,
	trailing,
	className,
}: AdminTableToolbarProps) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center gap-2.5 [&_[data-slot=select-trigger]]:h-8 [&_[data-slot=select-trigger]]:min-w-0 [&_[data-slot=select-trigger]]:shadow-none sm:[&_[data-slot=select-trigger]]:min-w-44 [&_[data-slot=select-value]]:whitespace-nowrap",
				className,
			)}
		>
			<SearchInput
				value={searchValue}
				onChange={onSearchChange}
				placeholder={searchPlaceholder}
				className={cn("h-8 w-full shadow-none sm:max-w-xs", searchClassName)}
			/>
			<div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
				{onReset && (
					<Button variant="ghost-muted" size="xs" onClick={onReset}>
						Hapus filter
					</Button>
				)}
				{children}
				{trailing && <div className="w-full sm:w-auto">{trailing}</div>}
			</div>
		</div>
	);
}

interface AdminTablePaginationWrapperProps {
	children: React.ReactNode;
	className?: string;
}

export function AdminTablePaginationWrapper({ children, className }: AdminTablePaginationWrapperProps) {
	return <div className={cn("border-t px-3 py-2", className)}>{children}</div>;
}

export function AdminTablePagination({
	onPrevious,
	onNext,
	hasPrevious,
	hasNext,
	totalCount,
	className,
}: {
	onPrevious: () => void;
	onNext: () => void;
	hasPrevious: boolean;
	hasNext: boolean;
	totalCount?: number;
	className?: string;
}) {
	return (
		<AdminTablePaginationWrapper className={className}>
			<PaginationButtons
				onPrevious={onPrevious}
				onNext={onNext}
				hasPrevious={hasPrevious}
				hasNext={hasNext}
				totalCount={totalCount}
			/>
		</AdminTablePaginationWrapper>
	);
}
