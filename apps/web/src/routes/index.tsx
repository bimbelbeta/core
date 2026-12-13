import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import Header from "@/components/shared/header";
import { useRevealOnScroll } from "@/hooks/use-reveal-on-scroll";
import { createMeta } from "@/lib/seo-utils";
import { FAQ } from "./-home/faq";
import { Features } from "./-home/features";
import Footer from "./-home/footer";
import { Hero } from "./-home/hero";
import { Pricing } from "./-home/pricing";
import { Statement } from "./-home/statement";
import Testimonial from "./-home/testimonial";

export const Route = createFileRoute("/")({
	head: () => ({
		meta: createMeta({
			description:
				"Ubah persiapan ujian SNBT/UTBK menjadi lebih mudah dan terstruktur dengan BimbelBeta. Materi lengkap, latihan soal interaktif, dan analisis progres belajar.",
			image: "/og-image.png",
		}),
	}),
	component: HomeComponent,
});

function HomeComponent() {
	const mainRef = useRef<HTMLElement>(null);
	useRevealOnScroll(mainRef);

	return (
		<main ref={mainRef} className="bg-background">
			<Header />
			<Hero />
			<Statement />
			<Features />
			<Testimonial />
			<Pricing />
			<FAQ />
			<Footer />
		</main>
	);
}
