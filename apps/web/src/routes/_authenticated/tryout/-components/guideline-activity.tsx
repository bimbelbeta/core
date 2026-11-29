import { type SubjectCategory, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { ArrowUpRightIcon, CalendarBlankIcon, InfoIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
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
			{/*
			<Card className="border border-secondary-500 bg-secondary-500/20">
				<CardHeader className="flex items-center justify-between gap-4">
					<CardTitle className="font-semibold text-primary-800 sm:text-2xl">Mulai Tryout Sekarang</CardTitle>
				</CardHeader>
			</Card>
			*/}

			<section className="space-y-4">
				<div className="flex items-end justify-between gap-4">
					<div className="space-y-1">
						<Typography variant="subtitle2">Tryout yang tersedia</Typography>
						<Typography tone="muted">Pilih TO publik lalu masukkan kode akses seperti biasa.</Typography>
					</div>
					<Dialog>
						<DialogTrigger asChild>
							<Button variant="outline" size="sm">
								<InfoIcon weight="bold" />
								Petunjuk Pengerjaan
							</Button>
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
					const allowedCategories = LEVEL_CATEGORIES[level];
					const allPublishedTryouts = publishedTryouts.data?.items ?? [];
					const visibleTryouts = allPublishedTryouts.filter((tryout) => {
						const category = normalizeTryoutCategory(tryout.category);
						return category !== null && allowedCategories.includes(category);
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
									<Card key={tryout.id} className="flex flex-col gap-4 p-4">
										<div className="space-y-2">
											<div className="flex items-start justify-between gap-3">
												<div className="space-y-1">
													<Typography variant="subtitle4" className="leading-tight">
														{tryout.title}
													</Typography>
													<Typography tone="muted">{SUBJECT_CATEGORY_LABELS[category]}</Typography>
												</div>
												<Badge variant={tryout.isOpen ? "default" : "secondary"} className="shrink-0">
													{tryout.isOpen ? "Dibuka" : "Belum dibuka"}
												</Badge>
											</div>
											<Separator />
											<Typography tone="muted">
												{tryout.isOpen
													? "Siap dipilih dan dimulai dengan kode akses."
													: "Tryout ini sudah dipublikasikan, tetapi jadwalnya belum dibuka."}
											</Typography>
										</div>
										<TryoutStartConfirmation tryoutId={tryout.id} disabled={!tryout.isOpen}>
											<Button className="w-full" disabled={!tryout.isOpen}>
												Pilih Tryout
											</Button>
										</TryoutStartConfirmation>
									</Card>
								);
							})}
						</div>
					);
				})()}
			</section>

			<Card className="border-secondary-500 bg-secondary-500/20 border">
				<CardHeader className="flex items-center justify-between gap-4">
					<CardTitle className="font-normal sm:text-2xl">
						Akses Pembahasan Dengan <span className="font-semibold">Tryout Premium</span>
					</CardTitle>
					<CardAction className="mt-auto">
						<Button size="icon" asChild>
							<Link to="/premium" aria-label="Lihat Tryout Premium">
								<ArrowUpRightIcon weight="bold" />
							</Link>
						</Button>
					</CardAction>
				</CardHeader>
			</Card>
		</section>
	);
}

function TryoutGuidelinesContent() {
	return (
		<div className="space-y-4 text-sm">
			<div className="space-y-2">
				<Typography variant="subtitle4" className="flex items-center gap-2">
					<span>🔒</span> Aturan Pengerjaan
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
				<Typography variant="subtitle4" className="flex items-center gap-2">
					<span>💡</span> Tips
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

			<Typography variant="body" className="font-medium">
				Siap? Yuk mulai tryoutnya! Semangat 💪🔥
			</Typography>
		</div>
	);
}

function PublishedTryoutSkeleton() {
	return (
		<Card className="flex flex-col gap-4 p-4">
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
