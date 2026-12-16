import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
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
	meta?: string;
	trend?: number | null;
}) {
	return (
		<div className="relative px-4 py-2">
			<div className="flex items-center justify-between gap-4 sm:block">
				<div className="min-w-0">
					<p className="text-muted-foreground text-meta leading-tight">{label}</p>
					{meta && <p className="text-muted-foreground text-meta mt-0.5 tabular-nums sm:hidden">{meta}</p>}
				</div>
				<p className="text-foreground text-metric shrink-0 tabular-nums sm:mt-2">{value}</p>
			</div>
			{trend !== undefined && (
				<div className="absolute top-2 right-4 hidden sm:block">
					<Trend value={trend} />
				</div>
			)}
			{meta && <p className="text-muted-foreground text-meta mt-1 hidden tabular-nums sm:block">{meta}</p>}
		</div>
	);
}

export function SectionCards() {
	const { data: stats, isLoading } = useQuery(orpc.admin.dashboard.stats.queryOptions());

	if (isLoading || !stats) {
		return (
			<div className="bg-card rounded-xl border">
				<div className="grid gap-px sm:grid-cols-3">
					{[1, 2, 3].map((item) => (
						<div key={item} className="px-4 py-2">
							<div className="flex items-center justify-between gap-4 sm:block">
								<div className="min-w-0 space-y-1">
									<Skeleton className="h-4 w-24" />
									<Skeleton className="h-3.5 w-32 sm:hidden" />
								</div>
								<Skeleton className="h-7 w-20 shrink-0 sm:mt-2" />
							</div>
							<Skeleton className="mt-1 hidden h-3.5 w-36 sm:block" />
						</div>
					))}
				</div>
			</div>
		);
	}

	return (
		<div className="bg-card rounded-xl border">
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
		</div>
	);
}
