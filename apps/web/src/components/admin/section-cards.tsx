import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupiah } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

const percentage = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const number = new Intl.NumberFormat("id-ID");

function Trend({ value }: { value: number | null }) {
	if (value === null) return null;

	const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
	const Icon = direction === "up" ? ArrowUpRightIcon : direction === "down" ? ArrowDownRightIcon : MinusIcon;

	return (
		<span
			className={cn(
				"text-meta flex items-center gap-1 font-medium whitespace-nowrap",
				direction === "up" && "text-green-800",
				direction === "down" && "text-destructive",
				direction === "flat" && "text-muted-foreground",
			)}
		>
			<Icon className="size-3" weight="bold" />
			{direction === "flat" ? (
				"Stabil"
			) : (
				<>
					<span className="tabular-nums">
						{direction === "up" ? "+" : ""}
						{percentage.format(value)}%
					</span>
					<span className="text-muted-foreground font-normal">vs bulan lalu</span>
				</>
			)}
		</span>
	);
}

function Stat({
	label,
	value,
	meta,
	trend,
}: {
	label: ReactNode;
	value: ReactNode;
	meta?: ReactNode;
	trend?: number | null;
}) {
	return (
		<div className="px-4 py-2">
			<div className="flex items-center justify-between gap-4 sm:block">
				<div className="min-w-0">
					<div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
						<p className="text-muted-foreground text-meta leading-tight">{label}</p>
						{trend !== undefined && <Trend value={trend} />}
					</div>
					{meta && <div className="text-muted-foreground text-meta mt-0.5 tabular-nums sm:hidden">{meta}</div>}
				</div>
				<div className="text-foreground text-metric shrink-0 tabular-nums sm:mt-2">{value}</div>
			</div>
			{meta && <div className="text-muted-foreground text-meta mt-1 hidden tabular-nums sm:block">{meta}</div>}
		</div>
	);
}

export function SectionCards() {
	const {
		data: stats,
		isLoading,
		isLoadingError,
		error,
		refetch,
	} = useQuery(orpc.admin.dashboard.stats.queryOptions());

	if (isLoadingError) {
		return (
			<Card variant="flush">
				<ErrorState title="Statistik gagal dimuat" error={error} onRetry={refetch} />
			</Card>
		);
	}

	if (isLoading || !stats) {
		return (
			<Card variant="flush">
				<div className="grid gap-px sm:grid-cols-3">
					{["Total pengguna", "Total soal", "Pendapatan bulan ini"].map((label) => (
						<Stat
							key={label}
							label={label}
							value={<Skeleton className="h-5.5 w-20" />}
							meta={<Skeleton className="h-4 w-36" />}
						/>
					))}
				</div>
			</Card>
		);
	}

	return (
		<Card variant="flush">
			<div className="grid gap-px sm:grid-cols-3">
				<Stat
					label="Total pengguna"
					value={number.format(stats.totalUsers)}
					trend={stats.usersTrend}
					meta={
						stats.totalUsers > 0
							? `${number.format(stats.premiumUsers)} premium · ${number.format(stats.totalUsers - stats.premiumUsers)} gratis`
							: "Belum ada pengguna terdaftar"
					}
				/>
				<Stat
					label="Total soal"
					value={number.format(stats.totalQuestions)}
					meta={
						stats.totalQuestions > 0
							? `${number.format(stats.totalQuestions - stats.essayQuestions)} pilihan ganda · ${number.format(stats.essayQuestions)} esai`
							: "Belum ada soal"
					}
				/>
				<Stat
					label="Pendapatan bulan ini"
					value={formatRupiah(stats.monthlyRevenue)}
					trend={stats.revenueTrend}
					meta={stats.monthlyRevenue > 0 ? "Dari transaksi sukses bulan berjalan" : "Belum ada transaksi bulan ini"}
				/>
			</div>
		</Card>
	);
}
