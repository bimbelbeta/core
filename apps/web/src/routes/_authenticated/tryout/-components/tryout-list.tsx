import { ArrowRightIcon, CalendarBlankIcon, CheckIcon, ClockIcon, TrayIcon } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { formatDateMedium } from "@/lib/format-date";
import { formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { TryoutStartConfirmation } from "./tryout-start-confirmation";

type TryoutLevel = "tka" | "utbk";
type TryoutStatus = "dibuka" | "berlangsung" | "selesai" | "segera" | "berakhir";

const FILTERS = [
	{ value: "semua", label: "Semua" },
	{ value: "dibuka", label: "Dibuka" },
	{ value: "berlangsung", label: "Berlangsung" },
	{ value: "selesai", label: "Selesai" },
] as const;

const STATUS_BADGE: Record<TryoutStatus, { label: string; className: string }> = {
	dibuka: { label: "Dibuka", className: "bg-secondary-100/50 text-secondary-800" },
	berlangsung: { label: "Berlangsung", className: "bg-secondary-700 text-white" },
	selesai: { label: "Selesai", className: "bg-secondary-100/50 text-secondary-800" },
	segera: { label: "Segera", className: "bg-neutral-200/60 text-neutral-700" },
	berakhir: { label: "Berakhir", className: "bg-neutral-200/60 text-neutral-700" },
};

const LEVEL_COPY = {
	utbk: {
		subtitle: "Pilih paket TryOut UTBK untuk langsung mulai persiapan soal.",
		unit: "Subtes",
		dibuka: "Siap dikerjakan. Langsung pilih target universitas lalu masuk daftar subtes.",
		berlangsung: "Progres tersimpan. Lanjutkan sebelum timer subtes berakhir.",
	},
	tka: {
		subtitle: "Pilih paket TryOut TKA untuk langsung masuk ke daftar mapel.",
		unit: "Mapel",
		dibuka: "Siap dikerjakan. Langsung masuk daftar mapel TKA tanpa pilih universitas.",
		berlangsung: "Progres tersimpan. Lanjutkan mapel yang sedang berjalan.",
	},
} as const;

export function TryoutList({ level }: { level: TryoutLevel }) {
	const now = useNow(60_000);
	const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("semua");
	const { data, isPending } = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100, level } }),
		retry: false,
		meta: { skipErrorToast: true },
	});

	const tryouts = (data?.items ?? [])
		.map((tryout) => {
			const status: TryoutStatus =
				tryout.attemptStatus === "finished"
					? "selesai"
					: tryout.attemptStatus === "ongoing"
						? "berlangsung"
						: tryout.isOpen
							? "dibuka"
							: tryout.endsAt && tryout.endsAt.getTime() < now
								? "berakhir"
								: "segera";
			return { ...tryout, status };
		})
		.filter((tryout) => filter === "semua" || tryout.status === filter);

	return (
		<section className="flex flex-col gap-5">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-1">
					<Typography variant="subtitle2">Tryout yang Tersedia</Typography>
					<Typography tone="muted">{LEVEL_COPY[level].subtitle}</Typography>
				</div>
				<div className="flex flex-wrap gap-1.5">
					{FILTERS.map((option) => (
						<button
							key={option.value}
							type="button"
							aria-pressed={filter === option.value}
							onClick={() => setFilter(option.value)}
							className={cn(
								"rounded-full border px-3 py-1.5 text-xs font-medium transition duration-150 ease-(--ease-out) active:scale-97",
								filter === option.value
									? "border-secondary-700 bg-secondary-100/50 text-secondary-800"
									: "text-muted-foreground hover:border-secondary-700 border-neutral-200 bg-white",
							)}
						>
							{option.label}
						</button>
					))}
				</div>
			</div>

			{isPending ? (
				<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
					<TryoutCardSkeleton />
					<TryoutCardSkeleton />
					<TryoutCardSkeleton />
				</div>
			) : tryouts.length === 0 ? (
				<div className="rounded-2xl border border-neutral-200 bg-white px-6 py-8">
					<EmptyState
						icon={
							<span className="bg-secondary-100/50 text-secondary-700 flex size-16 items-center justify-center rounded-full">
								<TrayIcon className="size-8" />
							</span>
						}
						title={`Belum ada tryout ${level.toUpperCase()} yang tersedia`}
						desc={`Paket tryout ${level.toUpperCase()} baru sedang disiapkan. Cek kembali jadwal berikutnya atau lihat riwayat hasilmu.`}
						action={
							<Button render={<Link to="/tryout" search={{ level, tab: "hasil" }} resetScroll={false} />}>
								Lihat hasil tryout
							</Button>
						}
					/>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{tryouts.map((tryout) => (
						<TryoutCard key={tryout.id} tryout={tryout} level={level} />
					))}
				</div>
			)}
		</section>
	);
}

interface TryoutCardProps {
	level: TryoutLevel;
	tryout: {
		id: number;
		title: string;
		category: keyof typeof SUBJECT_CATEGORY_LABELS;
		status: TryoutStatus;
		attemptId: number | null;
		startsAt: Date | null;
		endsAt: Date | null;
	};
}

function TryoutCard({ tryout, level }: TryoutCardProps) {
	const copy = LEVEL_COPY[level];
	const active = useQuery({ ...orpc.tryout.active.queryOptions(), enabled: tryout.status === "berlangsung" });
	const history = useQuery({ ...orpc.tryout.history.queryOptions(), enabled: tryout.status === "selesai" });
	const activeAttempt = active.data?.find((item) => item.id === tryout.id);
	const finishedAttempt = history.data?.find((item) => item.id === tryout.attemptId);
	const categoryLabel = level === "utbk" ? "UTBK" : `TKA ${SUBJECT_CATEGORY_LABELS[tryout.category]}`;

	const meta: Record<TryoutStatus, { icon: Icon; label: string | null }> = {
		dibuka: { icon: CalendarBlankIcon, label: tryout.endsAt ? `Aktif s/d ${formatDateMedium(tryout.endsAt)}` : null },
		berlangsung: {
			icon: ClockIcon,
			label: activeAttempt
				? `${copy.unit} ${Math.min(activeAttempt.completedSubtests + 1, activeAttempt.totalSubtests)}/${activeAttempt.totalSubtests}`
				: null,
		},
		selesai: {
			icon: CheckIcon,
			label: typeof finishedAttempt?.score === "number" ? `Skor Akhir: ${formatScore(finishedAttempt.score)}` : null,
		},
		segera: { icon: CalendarBlankIcon, label: tryout.startsAt ? `Dibuka ${formatDateMedium(tryout.startsAt)}` : null },
		berakhir: { icon: ClockIcon, label: "Masa aktif selesai" },
	};
	const description: Record<TryoutStatus, string> = {
		dibuka: copy.dibuka,
		berlangsung: copy.berlangsung,
		selesai: "Tryout selesai dikerjakan. Skor & pembahasan sudah terbuka.",
		segera: "Tryout belum dibuka. Nantikan jadwal pembukaan di BimbelBeta.",
		berakhir: "Masa aktif tryout telah berakhir dan tidak dapat dikerjakan lagi.",
	};
	const { icon: MetaIcon, label: metaLabel } = meta[tryout.status];
	const isMuted = tryout.status === "segera" || tryout.status === "berakhir";

	return (
		<article
			className={cn(
				"flex flex-col justify-between gap-5 rounded-2xl border bg-white p-5 shadow-sm",
				tryout.status === "berlangsung" ? "border-secondary-700" : "border-neutral-200",
			)}
		>
			<div className="flex flex-col gap-3.5">
				<div className="flex items-start justify-between gap-3">
					<div className="space-y-1">
						<Typography variant="subtitle4">{tryout.title}</Typography>
						<Typography variant="caption">{categoryLabel}</Typography>
					</div>
					<span
						className={cn(
							"shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
							STATUS_BADGE[tryout.status].className,
						)}
					>
						{STATUS_BADGE[tryout.status].label}
					</span>
				</div>
				<Separator />
				<Typography tone="muted">{description[tryout.status]}</Typography>
				<div className="min-h-7">
					{metaLabel && (
						<span
							className={cn(
								"inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums",
								isMuted ? "bg-neutral-200/40 text-neutral-700" : "bg-secondary-100/40 text-secondary-800",
							)}
						>
							<MetaIcon className="size-3.5" />
							{metaLabel}
						</span>
					)}
				</div>
			</div>

			{tryout.status === "dibuka" && (
				<TryoutStartConfirmation tryoutId={tryout.id} isUtbk={level === "utbk"}>
					<Button className="w-full">
						Kerjakan Tryout
						<ArrowRightIcon weight="bold" />
					</Button>
				</TryoutStartConfirmation>
			)}
			{tryout.status === "berlangsung" && (
				<Button className="w-full" render={<Link to="/tryout/$tryoutId" params={{ tryoutId: tryout.id.toString() }} />}>
					Lanjutkan Tryout
					<ArrowRightIcon weight="bold" />
				</Button>
			)}
			{tryout.status === "selesai" && tryout.attemptId !== null && (
				<Button
					variant="outline-secondary"
					className="w-full"
					render={<Link to="/tryout/results/$attemptId" params={{ attemptId: tryout.attemptId.toString() }} />}
				>
					Lihat Hasil & Pembahasan
				</Button>
			)}
			{isMuted && (
				<Button disabled className="w-full">
					{tryout.status === "segera" ? "Belum Dibuka" : "Tryout Berakhir"}
				</Button>
			)}
		</article>
	);
}

function TryoutCardSkeleton() {
	return (
		<article
			aria-hidden
			className="flex flex-col justify-between gap-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"
		>
			<div className="flex flex-col gap-3.5">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0 flex-1 space-y-1">
						<div className="flex h-6 items-center">
							<Skeleton className="h-4.5 w-3/4" />
						</div>
						<div className="flex h-4 items-center">
							<Skeleton className="h-3 w-16" />
						</div>
					</div>
					<Skeleton className="h-6 w-16 shrink-0" />
				</div>
				<Separator />
				<div className="space-y-1.5 py-0.5">
					<Skeleton className="h-3.5 w-full" />
					<Skeleton className="h-3.5 w-2/3" />
				</div>
				<Skeleton className="h-7 w-36" />
			</div>
			<Skeleton className="h-10 w-full" />
		</article>
	);
}
