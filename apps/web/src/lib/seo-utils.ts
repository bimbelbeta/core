import { siteConfig } from "./seo-config";

interface MetaProps {
	title?: string;
	description?: string;
	image?: string;
	noIndex?: boolean;
	canonical?: string;
}

export function createMeta({ title, description, image, noIndex, canonical }: MetaProps = {}) {
	const fullTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.name;
	const metaDescription = description || siteConfig.description;
	const ogImage = image || siteConfig.ogImage;
	const canonicalUrl = canonical || siteConfig.url;

	return [
		{ title: fullTitle },
		{ name: "description", content: metaDescription },
		{ name: "keywords", content: siteConfig.keywords.join(", ") },
		{ name: "author", content: siteConfig.name },

		{ property: "og:title", content: fullTitle },
		{ property: "og:description", content: metaDescription },
		{ property: "og:type", content: siteConfig.type },
		{ property: "og:url", content: canonicalUrl },
		{ property: "og:image", content: ogImage },
		{ property: "og:image:width", content: "1200" },
		{ property: "og:image:height", content: "630" },
		{ property: "og:site_name", content: siteConfig.name },
		{ property: "og:locale", content: siteConfig.locale },

		{ name: "twitter:card", content: "summary_large_image" },
		{ name: "twitter:title", content: fullTitle },
		{ name: "twitter:description", content: metaDescription },
		{ name: "twitter:image", content: ogImage },
		{ name: "twitter:creator", content: siteConfig.twitterCreator },

		...(noIndex ? [{ name: "robots", content: "noindex, nofollow" }] : []),
	];
}

export function createCanonicalLink(canonical?: string) {
	return {
		rel: "canonical",
		href: canonical || siteConfig.url,
	};
}

export function createJsonLdScript(data: Record<string, unknown>) {
	return {
		type: "application/ld+json",
		children: JSON.stringify(data),
	};
}
