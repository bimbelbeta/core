import { Image } from "@unpic/react";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";

export function Features() {
	return (
		<section id="features" className="bg-background scroll-mt-20 overflow-x-hidden pb-20 xl:pb-40">
			<Container variant="flush">
				<Typography variant="display" as="h2" className="text-center" data-reveal>
					<span className="text-secondary-700 font-semibold">Bimbel Beta</span> Punya Solusinya
				</Typography>
				<div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
					<FeatureOne />
					<FeatureTwo />
					<FeatureThree />
				</div>
			</Container>
		</section>
	);
}

function FeatureOne() {
	return (
		<div
			data-reveal="2"
			className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 relative h-70 w-full rounded-xl border border-neutral-200 bg-linear-to-t from-neutral-100 via-66% p-5 text-center transition-transform duration-200 ease-out hover:-translate-y-1 md:mx-0 md:max-w-none md:p-6"
		>
			<Typography variant="subtitle2" as="h3">
				{" "}
				<span className="text-primary-900 font-semibold">Latihan Soal</span> dengan{" "}
				<span className="text-primary-900 font-semibold">Feedback</span> Instan!
			</Typography>
			<Typography variant="body">Jawab dan langsung dapat nilai serta pembahasan ringkas.</Typography>

			<Image
				src="/images/home/img-feature-1.webp"
				alt="Ilustrasi latihan soal dengan feedback instan"
				width={516}
				height={242}
				className="absolute bottom-0 left-1/2 aspect-516/242 w-4/5 -translate-x-1/2 lg:w-full 2xl:w-4/5"
			/>
		</div>
	);
}

function FeatureTwo() {
	return (
		<div
			data-reveal="3"
			className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 relative h-70 w-full rounded-xl border border-neutral-200 bg-linear-to-t from-neutral-100 via-66% p-5 text-center transition-transform duration-200 ease-out hover:-translate-y-1 md:mx-0 md:max-w-none md:p-6"
		>
			<Typography variant="subtitle2" as="h3">
				Simulasi <span className="text-primary-900 font-semibold">UTBK & Ranking</span> Nasional
			</Typography>
			<Typography variant="body">
				Ukur kesiapanmu lewat Tryout terjadwal. Cek posisimu di antara pesaing dari seluruh sekolah.
			</Typography>

			<Image
				src="/images/home/img-feature-2.webp"
				alt="Ilustrasi simulasi UTBK dan ranking nasional"
				width={566}
				height={228}
				className="absolute bottom-0 left-1/2 aspect-566/228 w-full -translate-x-1/2"
			/>
		</div>
	);
}

function FeatureThree() {
	return (
		<div
			className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 relative h-70 w-full rounded-xl border border-neutral-200 bg-linear-to-r from-neutral-100 via-66% p-5 text-center transition-transform duration-200 ease-out hover:-translate-y-1 md:mx-0 md:max-w-none md:p-6 last:md:col-span-2 last:md:text-left"
			data-reveal
		>
			<Typography variant="subtitle2" as="h3" className="md:max-w-xs">
				<span className="text-primary-900 font-semibold">Materi Video & Modul</span> yang Terstruktur Rapi
			</Typography>
			<Typography variant="body" className="md:mt-2 md:max-w-xs">
				Tak perlu bingung mulai dari mana. Akses video teori dan rangkuman yang disusun urut per topik dalam satu
				dashboard.
			</Typography>

			<Image
				src="/images/home/img-feature-3.webp"
				alt="Ilustrasi materi video dan modul terstruktur"
				width={725}
				height={350}
				className="absolute right-0 bottom-0 left-3 aspect-725/350 w-full md:right-0 md:left-auto md:w-1/2"
			/>
		</div>
	);
}
