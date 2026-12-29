import { FolderOpenIcon } from "@phosphor-icons/react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { cn } from "@/lib/utils";

interface AdminTableRootProps {
	children: React.ReactNode;
	className?: string;
}

export function AdminTableRoot({ children, className }: AdminTableRootProps) {
	return (
		<div
			className={cn(
				"bg-card @container flex min-h-0 flex-col overflow-clip rounded-xl border max-sm:flex-none",
				className,
			)}
		>
			{children}
		</div>
	);
}

interface AdminTableProps {
	children: React.ReactNode;
	className?: string;
}

export function AdminTable({ children, className }: AdminTableProps) {
	return <Table className={className}>{children}</Table>;
}

interface AdminTableHeaderProps {
	children: React.ReactNode;
	className?: string;
}

export function AdminTableHeader({ children, className }: AdminTableHeaderProps) {
	return (
		<TableHeader>
			<TableRow className={className}>{children}</TableRow>
		</TableHeader>
	);
}

interface AdminTableHeadProps {
	children?: React.ReactNode;
	className?: string;
}

export function AdminTableHead({ children, className }: AdminTableHeadProps) {
	return <TableHead className={className}>{children}</TableHead>;
}

export function AdminTableActionsHead() {
	return (
		<TableHead className="w-14">
			<span className="sr-only">Aksi</span>
		</TableHead>
	);
}

export function AdminTableActionsCell({ children }: { children: React.ReactNode }) {
	return <TableCell className="relative z-10 w-14 text-right">{children}</TableCell>;
}

type AdminTableBodyProps = (
	| { isError?: undefined; error?: undefined; onRetry?: undefined }
	| { isError: boolean; error: Error | null; onRetry: () => void }
) & {
	children: React.ReactNode;
	isLoading?: boolean;
	isPlaceholderData?: boolean;
	isEmpty?: boolean;
	emptyMessage?: string;
	emptyDescription?: string;
	emptyIcon?: React.ReactNode;
	emptyAction?: React.ReactNode;
	onResetFilters?: () => void;
	columns?: number;
	loadingRows?: number;
	className?: string;
};

export function AdminTableBody({
	children,
	isLoading,
	isPlaceholderData,
	isEmpty,
	isError,
	error,
	onRetry,
	emptyMessage = "Belum ada data untuk ditampilkan",
	emptyDescription,
	emptyIcon,
	emptyAction,
	onResetFilters,
	columns = 6,
	loadingRows,
	className,
}: AdminTableBodyProps) {
	const colSpan = columns;

	if (isError) {
		return (
			<TableBody>
				<TableRow className="hover:bg-transparent">
					<TableCell colSpan={colSpan} className="p-0">
						<div className="w-cq sticky left-0">
							<ErrorState error={error} onRetry={onRetry} />
						</div>
					</TableCell>
				</TableRow>
			</TableBody>
		);
	}

	if (isLoading || (isEmpty && isPlaceholderData)) {
		return (
			<TableBody>
				<TableSkeleton columns={colSpan} rows={loadingRows} />
			</TableBody>
		);
	}

	if (isEmpty) {
		const action = onResetFilters ? (
			<Button variant="outline" size="xs" onClick={onResetFilters}>
				Hapus filter
			</Button>
		) : (
			emptyAction
		);
		return (
			<TableBody>
				<TableRow className="hover:bg-transparent">
					<TableCell colSpan={colSpan} className="p-0">
						<Empty className="w-cq sticky left-0 min-h-48">
							<EmptyHeader>
								<EmptyMedia variant="icon">{emptyIcon ?? <FolderOpenIcon />}</EmptyMedia>
								<EmptyTitle>{emptyMessage}</EmptyTitle>
								{emptyDescription && <EmptyDescription>{emptyDescription}</EmptyDescription>}
							</EmptyHeader>
							{action}
						</Empty>
					</TableCell>
				</TableRow>
			</TableBody>
		);
	}

	return (
		<TableBody
			aria-busy={isPlaceholderData || undefined}
			className={cn(
				"transition-opacity duration-150 ease-(--ease-out) motion-reduce:transition-none",
				isPlaceholderData && "opacity-60",
				className,
			)}
		>
			{children}
		</TableBody>
	);
}

interface AdminTableRowProps {
	children: React.ReactNode;
	className?: string;
	selected?: boolean;
	tone?: "default" | "muted" | "success";
}

export function AdminTableRow({ children, className, selected, tone = "default" }: AdminTableRowProps) {
	return (
		<TableRow
			data-state={selected ? "selected" : undefined}
			className={cn(
				"group hover:bg-muted/70 relative",
				tone === "muted" && "opacity-50",
				tone === "success" && "bg-green-100/40",
				className,
			)}
		>
			{children}
		</TableRow>
	);
}

interface AdminTableCellProps {
	children: React.ReactNode;
	className?: string;
	variant?: "default" | "muted";
}

export function AdminTableCell({ children, className, variant = "default" }: AdminTableCellProps) {
	return (
		<TableCell className={cn(variant === "muted" && "text-muted-foreground text-meta", className)}>
			{children}
		</TableCell>
	);
}
