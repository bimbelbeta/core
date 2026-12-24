import { PaginationButtons } from "./pagination-buttons";
import type { PaginationButtonsProps } from "./pagination-buttons";

export function AdminTablePagination(props: PaginationButtonsProps) {
	if (!props.pageInfo) return null;
	return (
		<div className="border-t px-3 py-2">
			<PaginationButtons {...props} />
		</div>
	);
}
