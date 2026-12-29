import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { CalendarBlankIcon, CheckIcon, ClockIcon, TrayIcon } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { formatDateMedium } from "@/lib/format-date";
import { formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { TryoutStartConfirmation } from "./tryout-start-confirmation";

type TryoutStatus = "dibuka" | "berlangsung" | "selesai" | "segera" | "berakhir";

const FILTERS = [
	{ value: "semua", label: "Semua" },
	{ value: "dibuka", label: "Dibuka" },
	{ value: "berlangsung", label: "Berlangsung" },
	{ value: "selesai", label: "Selesai" },
] as const;

const FILTER_EMPTY_DESC = {
	dibuka: "Tryout yang siap dikerjakan akan muncul di sini.",
	berlangsung: "Tryout yang sedang kamu kerjakan akan muncul di sini.",
	selesai: "Tryout yang sudah kamu selesaikan akan muncul di sini.",
} as const;

const STATUS_BADGE = {
	dibuka: { label: "Dibuka", variant: "accent" },
	berlangsung: { label: "Berlangsung", variant: "default" },
	selesai: { label: "Selesai", variant: "accent" },
	segera: { label: "Segera", variant: "secondary" },
	berakhir: { label: "Berakhir", variant: "secondary" },
} as const satisfies Record<TryoutStatus, unknown>;

const LEVEL_COPY = {
	utbk: {
		subtitle: "Pilih paket tryout UTBK untuk langsung mulai persiapan soal.",
		unit: "Subtest",
		dibuka: "Siap dikerjakan. Langsung pilih target universitas lalu masuk daftar subtest.",
		berlangsung: "Progres tersimpan. Lanjutkan sebelum timer subtest berakhir.",
	},
	tka: {
		subtitle: "Pilih paket tryout TKA untuk langsung masuk ke daftar mapel.",
		unit: "Mapel",
		dibuka: "Siap dikerjakan. Langsung masuk daftar mapel TKA tanpa pilih universitas.",
		berlangsung: "Progres tersimpan. Lanjutkan mapel yang sedang berjalan.",
	},
} as const;

const EMPTY_ICON = (
	<span className="bg-secondary-100/50 text-secondary-700 flex size-16 items-center justify-center rounded-full">
		<TrayIcon className="size-8" />
	</span>
);

export function TryoutList({ level }: { level: TryoutLevel }) {
	const now = useNow(60_000);
	const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("semua");
	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.tryout.list.queryOptions({ input: { limit: 100, level } }),
	);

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
					<Typography variant="section">Tryout yang tersedia</Typography>
					<Typography tone="muted">{LEVEL_COPY[level].subtitle}</Typography>
				</div>
				<ToggleGroup
					variant="pill"
					value={filter}
					onValueChange={(value) => value && setFilter(value)}
					aria-label="Status tryout"
					className="flex-wrap"
				>
					{FILTERS.map((option) => (
						<ToggleGroupItem key={option.value} value={option.value}>
							{option.label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>

			{isPending ? (
				<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
					<TryoutCardSkeleton />
					<TryoutCardSkeleton />
					<TryoutCardSkeleton />
				</div>
			) : isLoadingError ? (
				<Card variant="panel">
					<ErrorState title="Daftar tryout gagal dimuat" error={error} onRetry={refetch} />
				</Card>
			) : tryouts.length === 0 && filter !== "semua" && data.items.length > 0 ? (
				<Card variant="panel">
					<EmptyState
						icon={EMPTY_ICON}
						title={`Belum ada tryout ${level.toUpperCase()} yang ${filter}`}
						desc={FILTER_EMPTY_DESC[filter]}
						action={<Button onClick={() => setFilter("semua")}>Lihat semua tryout</Button>}
					/>
				</Card>
			) : tryouts.length === 0 ? (
				<Card variant="panel">
					<EmptyState
						icon={EMPTY_ICON}
						title={`Belum ada tryout ${level.toUpperCase()} yang tersedia`}
						desc={`Paket tryout ${level.toUpperCase()} baru sedang disiapkan. Cek kembali jadwal berikutnya atau lihat riwayat hasilmu.`}
						action={
							<Button render={<Link to="/tryout" search={{ level, tab: "hasil" }} resetScroll={false} />}>
								Lihat hasil tryout
							</Button>
						}
					/>
				</Card>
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
	tryout: Pick<
		BodyOutputs["tryout"]["list"]["items"][number],
		"id" | "title" | "category" | "attemptId" | "startsAt" | "endsAt"
	> & {
		status: TryoutStatus;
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
		segera: "Tryout belum dibuka. Nantikan jadwal pembukaan di Bimbel Beta.",
		berakhir: "Masa aktif tryout telah berakhir dan tidak dapat dikerjakan lagi.",
	};
	const { icon: MetaIcon, label: metaLabel } = meta[tryout.status];
	const isMuted = tryout.status === "segera" || tryout.status === "berakhir";

	return (
		<Card
			tone={tryout.status === "berlangsung" ? "active" : "default"}
			className="justify-between"
			render={<article />}
		>
			<div className="flex flex-col gap-4">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0 flex-1 space-y-1">
						<Typography variant="item" className="wrap-break-word">
							{tryout.title}
						</Typography>
						<Typography variant="caption">{categoryLabel}</Typography>
					</div>
					<Badge variant={STATUS_BADGE[tryout.status].variant} className="shrink-0">
						{STATUS_BADGE[tryout.status].label}
					</Badge>
				</div>
				<Separator />
				<Typography tone="muted">{description[tryout.status]}</Typography>
				<div className="min-h-8">
					{metaLabel && (
						<Badge size="lg" variant={isMuted ? "secondary" : "accent"}>
							<MetaIcon />
							{metaLabel}
						</Badge>
					)}
				</div>
			</div>

			{tryout.status === "dibuka" && (
				<TryoutStartConfirmation tryoutId={tryout.id} isUtbk={level === "utbk"}>
					<Button className="w-full">Kerjakan tryout</Button>
				</TryoutStartConfirmation>
			)}
			{tryout.status === "berlangsung" && (
				<Button className="w-full" render={<Link to="/tryout/$tryoutId" params={{ tryoutId: tryout.id.toString() }} />}>
					Lanjutkan tryout
				</Button>
			)}
			{tryout.status === "selesai" && tryout.attemptId !== null && (
				<Button
					variant="outline-secondary"
					className="w-full"
					render={<Link to="/tryout/results/$attemptId" params={{ attemptId: tryout.attemptId.toString() }} />}
				>
					Lihat hasil & pembahasan
				</Button>
			)}
			{isMuted && (
				<Button disabled className="w-full">
					{tryout.status === "segera" ? "Belum dibuka" : "Tryout berakhir"}
				</Button>
			)}
		</Card>
	);
}

function TryoutCardSkeleton() {
	return (
		<Card aria-hidden className="justify-between">
			<div className="flex flex-col gap-4">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0 flex-1 space-y-1">
						<div className="flex h-5.25 items-center">
							<Skeleton className="h-4 w-3/4" />
						</div>
						<div className="flex h-4 items-center">
							<Skeleton className="h-3 w-16" />
						</div>
					</div>
					<Skeleton className="h-5.5 w-16 shrink-0" />
				</div>
				<Separator />
				<div>
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-full" />
					</div>
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-2/3" />
					</div>
				</div>
				<Skeleton className="h-8 w-36" />
			</div>
			<Skeleton className="h-10 w-full" />
		</Card>
	);
}
