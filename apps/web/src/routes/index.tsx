import { createFileRoute } from "@tanstack/react-router";
import Header from "@/components/shared/header";
import { siteConfig } from "@/lib/seo-config";
import { createCanonicalLink, createJsonLdScript, createMeta } from "@/lib/seo-utils";
import { HOME_PAGE_CONTENT } from "./-home/data";
import { FAQ } from "./-home/faq";
import { Features } from "./-home/features";
import Footer from "./-home/footer";
import { Hero } from "./-home/hero";
import { Pricing } from "./-home/pricing";
import { Statement } from "./-home/statement";
import Testimonial from "./-home/testimonial";

const HOME_STRUCTURED_DATA = {
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "Organization",
			name: siteConfig.name,
			url: siteConfig.url,
			logo: `${siteConfig.url}/web-app-manifest-512x512.png`,
			sameAs: HOME_PAGE_CONTENT.footer.socials.map((social) => social.url),
		},
		{
			"@type": "WebSite",
			name: siteConfig.name,
			url: siteConfig.url,
			inLanguage: "id-ID",
		},
		{
			"@type": "FAQPage",
			mainEntity: HOME_PAGE_CONTENT.faq.map((item) => ({
				"@type": "Question",
				name: item.question,
				acceptedAnswer: {
					"@type": "Answer",
					text: item.answer,
				},
			})),
		},
	],
};

export const Route = createFileRoute("/")({
	head: () => ({
		meta: createMeta({
			description:
				"Ubah persiapan ujian SNBT/UTBK menjadi lebih mudah dan terstruktur dengan Bimbel Beta. Materi lengkap, latihan soal interaktif, dan analisis progres belajar.",
		}),
		links: [createCanonicalLink(siteConfig.url)],
		scripts: [createJsonLdScript(HOME_STRUCTURED_DATA)],
	}),
	component: HomeComponent,
});

function HomeComponent() {
	return (
		<div className="bg-background">
			<Header />
			<main id="main-content">
				<Hero />
				<Statement />
				<Features />
				<Testimonial />
				<Pricing />
				<FAQ />
			</main>
			<Footer />
		</div>
	);
}
