import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export function GuidelineActivity({ level }: { level: TryoutLevel }) {
	const unit = level === "tka" ? "mapel TKA" : "subtest";

	return (
		<div className="flex flex-col gap-6">
			<Link
				to="/tryout"
				search={{ level, tab: "daftar" }}
				resetScroll={false}
				className="border-secondary-500 bg-secondary-100 hover:border-secondary-700 flex min-h-21.5 w-full items-center justify-between gap-4 rounded-xl border-2 px-5 py-4 transition duration-150 ease-(--ease-out) active:scale-99 sm:px-7"
			>
				<Typography variant="subtitle1" tone="accent" as="span">
					Mulai tryout sekarang
				</Typography>
				<span className="bg-secondary-700 flex size-10 shrink-0 items-center justify-center rounded-lg text-white shadow-xs">
					<ArrowUpRightIcon className="size-5" weight="bold" />
				</span>
			</Link>
			<section className="flex flex-col gap-4">
				<Typography variant="subtitle2">Petunjuk pengerjaan tryout</Typography>
				<div className="grid gap-4 md:grid-cols-2">
					<GuidelineCard
						title="Aturan pengerjaan"
						tone="primary"
						items={[
							"Hanya pengerjaan pertama yang masuk ranking. Setelah itu kamu bisa mengerjakan ulang untuk latihan.",
							`Setelah kamu menekan “Selesai / Kumpulkan” atau timer habis, ${unit} tersebut nggak bisa dibuka lagi di pengerjaan yang sama.`,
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
				<div className="bg-primary-600 rounded-xl px-6 py-4.5 text-center">
					<Typography variant="subtitle3" tone="inverse">
						Siap? Yuk mulai tryoutnya! Semangat!
					</Typography>
				</div>
			</section>
		</div>
	);
}

function GuidelineCard({ title, tone, items }: { title: string; tone: "primary" | "secondary"; items: string[] }) {
	return (
		<Card variant="flush">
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
		</Card>
	);
}
