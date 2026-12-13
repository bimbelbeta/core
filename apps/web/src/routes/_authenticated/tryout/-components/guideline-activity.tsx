import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { CalendarBlankIcon, InfoIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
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
			<section className="space-y-4">
				<div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
					<div className="space-y-1">
						<Typography variant="subtitle2">Tryout yang tersedia</Typography>
						<Typography tone="muted">Pilih tryout yang tersedia untuk mulai mengerjakan.</Typography>
					</div>
					<Dialog>
						<DialogTrigger render={<Button variant="outline" size="sm" />}>
							<InfoIcon weight="bold" />
							Petunjuk Pengerjaan
						</DialogTrigger>
						<DialogContent size="lg">
							<DialogHeader>
								<DialogTitle>Petunjuk Pengerjaan Try Out</DialogTitle>
							</DialogHeader>
							<TryoutGuidelinesContent />
						</DialogContent>
					</Dialog>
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

function TryoutGuidelinesContent() {
	return (
		<div className="space-y-4 text-sm">
			<div className="space-y-2">
				<Typography variant="subtitle4">
					<span className="mr-2">🔒</span>Aturan Pengerjaan
				</Typography>
				<ul className="list-disc space-y-1 pl-5">
					<li>Setiap subtes hanya bisa dikerjakan sekali selama masa aktif tryout berlangsung.</li>
					<li>Setelah kamu menekan “Selesai / Kumpulkan” atau timer habis, subtes tersebut nggak bisa diulang.</li>
					<li>Pembahasan soal baru terbuka setelah seluruh subtes dalam tryout ini rampung kamu kerjakan.</li>
					<li>
						Kalau tiba-tiba keluar dari halaman atau koneksi terputus, kamu masih bisa lanjut. Cukup kembali ke halaman
						tryout dan pilih “Lanjutkan” — tapi ingat ya, timer tetap berjalan!
					</li>
				</ul>
			</div>

			<div className="space-y-2">
				<Typography variant="subtitle4">
					<span className="mr-2">💡</span>Tips
				</Typography>
				<ul className="list-disc space-y-1 pl-5">
					<li>Pastikan baterai perangkat dan koneksi internet dalam kondisi aman dan stabil.</li>
					<li>Cek dulu jumlah soal & durasi, biar kamu bisa ngatur ritme ngerjainnya.</li>
					<li>Perhatikan masa aktif tryout, jangan ditunda sampai kedaluwarsa.</li>
					<li>Siapkan alat tulis atau kertas buat coret-coret hitungan.</li>
					<li>Kalau ada soal yang bikin ragu, tandai dulu aja—nanti bisa balik lagi kalau masih ada waktu.</li>
					<li>Setelah tryout selesai, sempetin lihat pembahasan dan perbaiki topik yang masih lemah.</li>
					<li>Coba kerjain dalam posisi & suasana kayak ujian asli biar makin kebiasa.</li>
				</ul>
			</div>

			<Typography weight="medium" variant="body">
				Siap? Yuk mulai tryoutnya! Semangat 💪🔥
			</Typography>
		</div>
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
