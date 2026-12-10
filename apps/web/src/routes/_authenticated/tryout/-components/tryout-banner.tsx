import { Image } from "@unpic/react";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const BANNERS = {
	utbk: {
		title: "TryOut UTBK",
		description: "Yuk belajar bersama untuk sukses dalam UTBK!",
		image: "/stock/tryout-utbk.webp",
	},
	tka: {
		title: "TryOut TKA",
		description: "Yuk berlatih untuk Tes Kemampuan Akademik!",
		image: "/stock/tryout-tka.webp",
	},
} as const;

export function TryoutBanner({ level }: { level: keyof typeof BANNERS }) {
	const banner = BANNERS[level];
	const isTka = level === "tka";

	return (
		<section className="relative pt-6">
			<div
				className={cn(
					"rounded-default from-primary-500 to-secondary-400 flex min-h-22 flex-col justify-center gap-1 bg-linear-to-r py-5 sm:min-h-38.5 sm:gap-0",
					isTka ? "pr-5 pl-36 sm:pl-66" : "pr-36 pl-5 sm:pr-72 sm:pl-14",
				)}
			>
				<Typography variant="subtitle1" tone="inverse" as="h1">
					{banner.title}
				</Typography>
				<Typography variant="subtitle3" weight="semibold">
					{banner.description}
				</Typography>
			</div>
			<Image
				src={banner.image}
				alt=""
				width={640}
				height={480}
				className={cn(
					"pointer-events-none absolute bottom-0 h-28 w-auto object-contain select-none sm:h-48",
					isTka ? "left-0 sm:left-2" : "right-0 sm:right-4",
				)}
			/>
		</section>
	);
}
