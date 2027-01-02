import { Image } from "@unpic/react";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";

export function Features() {
	return (
		<section id="features" className="bg-background scroll-mt-20 overflow-x-hidden pb-20 xl:pb-40">
			<Container variant="flush">
				<Typography variant="display" as="h2" className="text-center">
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
		<div className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 flex min-h-70 w-full flex-col overflow-hidden rounded-xl border bg-linear-to-t from-neutral-100 via-66% px-5 pt-5 text-center md:mx-0 md:max-w-none md:px-6 md:pt-6">
			<div className="mb-4 min-w-0">
				<Typography variant="section" as="h3" className="break-words">
					<span className="text-primary-900 font-semibold">Latihan Soal</span> dengan{" "}
					<span className="text-primary-900 font-semibold">Feedback</span> Instan!
				</Typography>
				<Typography variant="body" className="break-words">
					Jawab dan langsung dapat nilai serta pembahasan ringkas.
				</Typography>
			</div>

			<Image
				src="/images/home/img-feature-1.webp"
				alt="Ilustrasi latihan soal dengan feedback instan"
				width={516}
				height={242}
				loading="lazy"
				decoding="async"
				className="mx-auto mt-auto aspect-516/242 w-4/5"
			/>
		</div>
	);
}

function FeatureTwo() {
	return (
		<div className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 flex min-h-70 w-full flex-col overflow-hidden rounded-xl border bg-linear-to-t from-neutral-100 via-66% px-5 pt-5 text-center md:mx-0 md:max-w-none md:px-6 md:pt-6">
			<div className="mb-4 min-w-0">
				<Typography variant="section" as="h3" className="break-words">
					Simulasi <span className="text-primary-900 font-semibold">UTBK & Ranking</span> Nasional
				</Typography>
				<Typography variant="body" className="break-words">
					Ukur kesiapanmu lewat Tryout terjadwal. Cek posisimu di antara pesaing dari seluruh sekolah.
				</Typography>
			</div>

			<div className="-mx-5 mt-auto md:-mx-6">
				<Image
					src="/images/home/img-feature-2.webp"
					alt="Ilustrasi simulasi UTBK dan ranking nasional"
					width={566}
					height={228}
					loading="lazy"
					decoding="async"
					className="aspect-566/228 w-full"
				/>
			</div>
		</div>
	);
}

function FeatureThree() {
	return (
		<div className="via-primary-100 to-primary-300/80 xs:mx-auto xs:max-w-105 flex min-h-84 w-full flex-col overflow-hidden rounded-xl border bg-linear-to-r from-neutral-100 via-66% px-5 pt-5 text-center md:mx-0 md:grid md:min-h-70 md:max-w-none md:grid-cols-2 md:items-end md:gap-4 md:px-6 md:pt-6 md:text-left last:md:col-span-2">
			<div className="mb-4 min-w-0 md:mb-0 md:max-w-xs md:self-start md:pb-6">
				<Typography variant="section" as="h3" className="break-words">
					<span className="text-primary-900 font-semibold">Materi Video & Modul</span> yang Terstruktur Rapi
				</Typography>
				<Typography variant="body" className="break-words md:mt-2">
					Tak perlu bingung mulai dari mana. Akses video teori dan rangkuman yang disusun urut per topik dalam satu
					dashboard.
				</Typography>
			</div>

			<div className="-mx-5 mt-auto md:-mr-6 md:ml-0">
				<Image
					src="/images/home/img-feature-3.webp"
					alt="Ilustrasi materi video dan modul terstruktur"
					width={725}
					height={350}
					loading="lazy"
					decoding="async"
					className="aspect-725/350 w-full"
				/>
			</div>
		</div>
	);
}
