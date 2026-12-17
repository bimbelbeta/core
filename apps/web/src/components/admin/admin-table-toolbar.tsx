import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { cn } from "@/lib/utils";
import { PaginationButtons } from "./pagination-buttons";
import type { PaginationButtonsProps } from "./pagination-buttons";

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
		<div className={cn("flex flex-wrap items-center gap-2.5", className)}>
			<SearchInput
				value={searchValue}
				onChange={onSearchChange}
				placeholder={searchPlaceholder}
				className={cn("h-8 w-full shadow-none sm:max-w-xs", searchClassName)}
			/>
			<div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
				{children}
				{onReset && (
					<Button variant="ghost-muted" size="xs" onClick={onReset}>
						Hapus filter
					</Button>
				)}
				{trailing && <div className="w-full sm:w-auto">{trailing}</div>}
			</div>
		</div>
	);
}

export function AdminTablePagination(props: PaginationButtonsProps) {
	if (!props.pageInfo) return null;
	return (
		<div className="border-t px-3 py-2">
			<PaginationButtons {...props} />
		</div>
	);
}
