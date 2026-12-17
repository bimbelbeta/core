import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { cn } from "@/lib/utils";

interface AdminTableRootProps {
	children: React.ReactNode;
	className?: string;
}

export function AdminTableRoot({ children, className }: AdminTableRootProps) {
	return (
		<div className={cn("bg-card flex min-h-0 flex-col overflow-clip rounded-lg border max-sm:flex-none", className)}>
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

interface AdminTableBodyProps {
	children: React.ReactNode;
	isLoading?: boolean;
	isEmpty?: boolean;
	isError?: boolean;
	onRetry?: () => void;
	emptyMessage?: string;
	emptyAction?: React.ReactNode;
	onResetFilters?: () => void;
	columns?: number;
	loadingRows?: number;
	className?: string;
}

export function AdminTableBody({
	children,
	isLoading,
	isEmpty,
	isError,
	onRetry,
	emptyMessage = "Tidak ada data ditemukan.",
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
				<TableRow>
					<TableCell colSpan={colSpan} className="h-32 text-center">
						<p className="text-destructive">Data gagal dimuat.</p>
						<div className="mt-3 flex justify-center">
							<Button variant="outline" size="xs" onClick={onRetry} disabled={!onRetry}>
								Coba lagi
							</Button>
						</div>
					</TableCell>
				</TableRow>
			</TableBody>
		);
	}

	if (isLoading) {
		return (
			<TableBody>
				<TableSkeleton columns={colSpan} rows={loadingRows} />
			</TableBody>
		);
	}

	if (isEmpty) {
		const action =
			emptyAction ??
			(onResetFilters && (
				<Button variant="outline" size="xs" onClick={onResetFilters}>
					Hapus filter
				</Button>
			));
		return (
			<TableBody>
				<TableRow>
					<TableCell colSpan={colSpan} className="h-32 text-center">
						<p>{emptyMessage}</p>
						{action && <div className="mt-3 flex justify-center">{action}</div>}
					</TableCell>
				</TableRow>
			</TableBody>
		);
	}

	return <TableBody className={className}>{children}</TableBody>;
}

interface AdminTableRowProps {
	children: React.ReactNode;
	className?: string;
	tone?: "default" | "muted" | "success";
}

export function AdminTableRow({ children, className, tone = "default" }: AdminTableRowProps) {
	return (
		<TableRow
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
