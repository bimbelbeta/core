import { FolderOpenIcon, WarningCircleIcon } from "@phosphor-icons/react";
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
		<div className={cn("bg-card flex min-h-0 flex-col overflow-clip rounded-xl border max-sm:flex-none", className)}>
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
	emptyDescription?: string;
	emptyIcon?: React.ReactNode;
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
	emptyMessage = "Belum ada data untuk ditampilkan.",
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
						<Empty className="min-h-48">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<WarningCircleIcon className="text-destructive" />
								</EmptyMedia>
								<EmptyTitle className="text-destructive">Data gagal dimuat</EmptyTitle>
								<EmptyDescription>Periksa koneksi internet lalu coba lagi.</EmptyDescription>
							</EmptyHeader>
							<Button variant="outline" size="xs" onClick={onRetry} disabled={!onRetry}>
								Coba lagi
							</Button>
						</Empty>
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
				<TableRow className="hover:bg-transparent">
					<TableCell colSpan={colSpan} className="p-0">
						<Empty className="min-h-48">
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
