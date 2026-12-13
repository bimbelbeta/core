import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { ArrowUpRightIcon, CalendarBlankIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { TryoutStartConfirmation } from "./tryout-start-confirmation";

const LEVEL_CATEGORIES: Record<"tka" | "utbk", readonly SubjectCategory[]> = {
	tka: ["sd", "smp", "sma"],
	utbk: ["utbk"],
};

type TryoutLevel = keyof typeof LEVEL_CATEGORIES;

const ATTEMPT_STATUS_BADGES = {
	not_started: { label: "Belum Dikerjakan", variant: "secondary" },
	ongoing: { label: "Sedang Dikerjakan", variant: "warning" },
	finished: { label: "Selesai", variant: "success" },
} as const;

function normalizeTryoutCategory(category: string | null | undefined): SubjectCategory | null {
	if (!category) return null;
	const normalized = category.trim().toLowerCase();
	return SubjectCategorySchema.allows(normalized) ? normalized : null;
}

interface GuidelineActivityProps {
	level: TryoutLevel;
}

export function GuidelineActivity({ level }: GuidelineActivityProps) {
	const publishedTryouts = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		retry: false,
		meta: { skipErrorToast: true },
	});

	return (
		<section className="flex flex-col gap-6">
			<StartTryoutCta level={level} />
			<TryoutGuidelines level={level} />
			<section id={TRYOUT_LIST_ID} className="scroll-mt-24 space-y-4">
				<div className="flex items-end justify-between gap-4">
					<div className="space-y-1">
						<Typography variant="subtitle2">Tryout yang tersedia</Typography>
						<Typography tone="muted">Pilih tryout publik yang tersedia untuk mulai mengerjakan.</Typography>
					</div>
				</div>
				{(() => {
					const allowedCategorySet = new Set(LEVEL_CATEGORIES[level]);
					const allPublishedTryouts = publishedTryouts.data?.items ?? [];
					const visibleTryouts = allPublishedTryouts.filter((tryout) => {
						const category = normalizeTryoutCategory(tryout.category);
						return category !== null && allowedCategorySet.has(category);
					});

					if (publishedTryouts.isPending) {
						return (
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
								<PublishedTryoutSkeleton />
								<PublishedTryoutSkeleton />
								<PublishedTryoutSkeleton />
							</div>
						);
					}

					if (visibleTryouts.length === 0) {
						return (
							<EmptyState
								icon={<CalendarBlankIcon size={80} />}
								title="Belum ada Try Out publik"
								desc="Saat admin mempublikasikan TO baru, judul dan kategorinya akan muncul di sini."
							/>
						);
					}

					return (
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{visibleTryouts.map((tryout) => {
								const category = normalizeTryoutCategory(tryout.category) ?? "utbk";
								return (
									<Card key={tryout.id} variant="panel">
										<div className="space-y-2">
											<div className="flex items-start justify-between gap-3">
												<div className="space-y-1">
													<Typography variant="subtitle4">{tryout.title}</Typography>
													<Typography tone="muted">{SUBJECT_CATEGORY_LABELS[category]}</Typography>
												</div>
												<div className="flex shrink-0 flex-col items-end gap-1.5">
													<Badge variant={tryout.isOpen ? "default" : "secondary"}>
														{tryout.isOpen ? "Dibuka" : "Belum dibuka"}
													</Badge>
													<Badge variant={ATTEMPT_STATUS_BADGES[tryout.attemptStatus ?? "not_started"].variant}>
														{ATTEMPT_STATUS_BADGES[tryout.attemptStatus ?? "not_started"].label}
													</Badge>
												</div>
											</div>
											<Separator />
											<Typography tone="muted">
												{tryout.isOpen
													? "Tryout siap dipilih dan langsung dikerjakan."
													: "Tryout ini sudah dipublikasikan, tetapi jadwalnya belum dibuka."}
											</Typography>
										</div>
										{tryout.attemptStatus === "ongoing" ? (
											<Button
												className="w-full"
												render={<Link to="/tryout/$tryoutId" params={{ tryoutId: tryout.id.toString() }} />}
											>
												Lanjutkan
											</Button>
										) : (
											<TryoutStartConfirmation tryoutId={tryout.id} disabled={!tryout.isOpen}>
												<Button className="w-full" disabled={!tryout.isOpen}>
													Pilih Tryout
												</Button>
											</TryoutStartConfirmation>
										)}
									</Card>
								);
							})}
						</div>
					);
				})()}
			</section>
		</section>
	);
}

const TRYOUT_LIST_ID = "tryout-tersedia";

function TryoutGuidelines({ level }: GuidelineActivityProps) {
	const unit = level === "tka" ? "mapel TKA" : "subtes";

	return (
		<section className="flex flex-col gap-4">
			<Typography variant="subtitle2">Petunjuk Pengerjaan Try Out</Typography>
			<div className="grid gap-4 md:grid-cols-2">
				<GuidelineCard
					title="Aturan Pengerjaan"
					tone="primary"
					items={[
						`Setiap ${unit} hanya bisa dikerjakan sekali selama masa aktif tryout berlangsung.`,
						`Setelah kamu menekan “Selesai / Kumpulkan” atau timer habis, ${unit} tersebut nggak bisa diulang.`,
						`Pembahasan soal baru terbuka setelah seluruh ${unit} dalam tryout ini rampung kamu kerjakan.`,
						"Kalau tiba-tiba keluar dari halaman atau koneksi terputus, kamu masih bisa lanjut. Cukup kembali ke halaman tryout dan pilih “Lanjutkan” — tapi ingat ya, timer tetap berjalan!",
					]}
				/>
				<GuidelineCard
					title="Tips"
					tone="secondary"
					items={[
						"Pastikan baterai perangkat dan koneksi internet dalam kondisi aman dan stabil.",
						"Cek dulu jumlah soal & durasi, biar kamu bisa ngatur ritme ngerjainnya.",
						"Perhatikan masa aktif tryout, jangan ditunda sampai kedaluwarsa.",
						"Siapkan alat tulis atau kertas buat coret-coret hitungan.",
						"Kalau ada soal yang bikin ragu, tandai dulu aja—nanti bisa balik lagi kalau masih ada waktu.",
						"Setelah tryout selesai, sempetin lihat pembahasan dan perbaiki topik yang masih lemah.",
						"Coba kerjain dalam posisi & suasana kayak ujian asli biar makin kebiasa.",
					]}
				/>
			</div>
			<div className="bg-primary-600 rounded-2xl px-6 py-4.5 text-center">
				<Typography variant="subtitle3" tone="inverse">
					Siap? Yuk mulai tryoutnya! Semangat!
				</Typography>
			</div>
		</section>
	);
}

const CTA_CLASS =
	"rounded-default border-secondary-500 bg-secondary-100 hover:border-secondary-700 flex min-h-21.5 w-full items-center justify-between gap-4 border-2 px-5 py-4 text-left transition-colors sm:px-7";

function StartTryoutCta({ level }: GuidelineActivityProps) {
	const { data } = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		retry: false,
		meta: { skipErrorToast: true },
	});
	const allowedCategorySet = new Set(LEVEL_CATEGORIES[level]);
	const openTryouts = (data?.items ?? []).filter((tryout) => {
		const category = normalizeTryoutCategory(tryout.category);
		return (
			category !== null && allowedCategorySet.has(category) && tryout.isOpen && tryout.attemptStatus !== "finished"
		);
	});
	const onlyTryout = openTryouts.length === 1 ? openTryouts[0] : undefined;

	const content = (
		<>
			<Typography variant="subtitle1" tone="accent" as="span">
				Mulai Tryout Sekarang
			</Typography>
			<span className="bg-secondary-700 flex size-10 shrink-0 items-center justify-center rounded-lg text-white shadow-xs">
				<ArrowUpRightIcon className="size-5" weight="bold" />
			</span>
		</>
	);

	if (onlyTryout?.attemptStatus === "ongoing") {
		return (
			<Link to="/tryout/$tryoutId" params={{ tryoutId: onlyTryout.id.toString() }} className={CTA_CLASS}>
				{content}
			</Link>
		);
	}

	if (onlyTryout) {
		return (
			<TryoutStartConfirmation tryoutId={onlyTryout.id}>
				<button type="button" className={CTA_CLASS}>
					{content}
				</button>
			</TryoutStartConfirmation>
		);
	}

	return (
		<button
			type="button"
			className={CTA_CLASS}
			onClick={() => document.getElementById(TRYOUT_LIST_ID)?.scrollIntoView({ behavior: "smooth", block: "start" })}
		>
			{content}
		</button>
	);
}

function GuidelineCard({ title, tone, items }: { title: string; tone: "primary" | "secondary"; items: string[] }) {
	return (
		<section className="border-primary-200 overflow-hidden rounded-2xl border bg-white">
			<div className={cn("px-5 py-3.5", tone === "primary" ? "bg-primary-600" : "bg-secondary-700")}>
				<Typography variant="subtitle3" tone="inverse">
					{title}
				</Typography>
			</div>
			<ul className="flex flex-col gap-3 p-5">
				{items.map((item) => (
					<li key={item} className="flex gap-3">
						<span
							className={cn(
								"mt-1.5 size-2 shrink-0 rounded-full",
								tone === "primary" ? "bg-primary-600" : "bg-secondary-700",
							)}
						/>
						<Typography variant="body" as="span">
							{item}
						</Typography>
					</li>
				))}
			</ul>
		</section>
	);
}

function PublishedTryoutSkeleton() {
	return (
		<Card variant="panel">
			<div className="space-y-2">
				<Skeleton className="h-5 w-3/4" />
				<Skeleton className="h-4 w-20" />
				<Skeleton className="h-px w-full" />
				<Skeleton className="h-4 w-full" />
			</div>
			<Skeleton className="h-9 w-full" />
		</Card>
	);
}
