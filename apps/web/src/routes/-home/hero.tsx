import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Button } from "@/components/ui/button";
import { Highlight } from "@/components/ui/highlight";
import { Typography } from "@/components/ui/typography";

/*
  [clip-path:polygon(0_0,100%_0,100%_70%,50%_85%,0%_70%)]
  Sudut = 85%
  Horizontal position = 50%
  Tinggi garis = 70%
*/

export function Hero() {
	return (
		<section className="via-primary-100 to-primary-300/80 clip-hero pt-safe relative mx-auto flex w-full flex-col items-center justify-start overflow-hidden bg-radial from-neutral-100 via-66% *:max-w-5xl">
			<div className="container mx-auto flex max-w-5xl shrink-0 flex-col items-center px-4 pt-28 md:pt-40">
				<div className="flex flex-col items-center gap-3 text-center md:gap-4">
					<div className="animate-rise-lead motion-reduce:animate-none">
						<Typography variant="hero">
							Rumah Baru untuk{" "}
							<Highlight variant="darkBlue" weight={"bold"}>
								Persiapan UTBK-mu,
							</Highlight>{" "}
							<br className="hidden lg:block" />
							<Highlight variant="darkBlue" weight={"bold"}>
								Satu Tempat
							</Highlight>{" "}
							untuk{" "}
							<Highlight variant="darkBlue" weight={"bold"}>
								Semua
							</Highlight>{" "}
							Targetmu!
						</Typography>
					</div>

					<div className="animate-rise-sub max-w-sm motion-reduce:animate-none md:max-w-lg">
						<Typography variant="body">
							Nikmati ekosistem lengkap dari materi hingga simulasi ujian di satu tempat. Kamu fokus belajar biar kami
							yang atur sistemnya.
						</Typography>
					</div>

					<div className="animate-rise-cta flex w-full flex-wrap items-center justify-center gap-2 motion-reduce:animate-none *:max-sm:text-xs">
						<div>
							<Button size="lg" render={<Link to="/login" />}>
								Mulai perjalananmu
							</Button>
						</div>
						<div>
							<Button variant="white" size="lg" render={<Link to="/" hash="features" />}>
								Lihat fitur
							</Button>
						</div>
					</div>
				</div>
			</div>

			<div className="animate-rise-media w-full -translate-y-1.5 motion-reduce:animate-none">
				<Image
					src="/images/home/hero.webp"
					alt=""
					layout="fullWidth"
					loading="eager"
					fetchPriority="high"
					className="aspect-1355/610 w-full"
				/>
			</div>
		</section>
	);
}
