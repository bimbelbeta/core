import { type PartProps, renderElement } from "@ui-sdk/react/primitive";
import { Image } from "@unpic/react";
import type * as React from "react";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type PageBannerProps = {
	title: React.ReactNode;
	description?: React.ReactNode;
	image?: { src: string; alt: string };
	backdrop?: string;
	children?: React.ReactNode;
};

function PageBanner({ title, description, image, backdrop, children }: PageBannerProps) {
	return (
		<section
			data-slot="page-banner"
			className="rounded-default from-primary-500 to-secondary-400 relative overflow-hidden bg-linear-to-r"
		>
			{backdrop && (
				<img
					src={backdrop}
					alt=""
					className="absolute inset-y-0 right-0 hidden h-full w-1/2 mask-l-from-67% object-cover select-none sm:block"
				/>
			)}
			<div
				className={cn(
					"grid grid-cols-1 gap-6 px-6 pt-8 sm:grid-cols-3 sm:items-center sm:px-10 sm:py-10",
					image ? "pb-0" : "pb-8",
				)}
			>
				<div className="relative z-10 flex flex-col gap-2 sm:col-span-2">
					<Typography tone="inverse" variant="subtitle1" weight="bold" as="h1">
						{title}
					</Typography>
					{description && <Typography tone="inverse">{description}</Typography>}
					{children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
				</div>
				{image && (
					<div className="relative -mx-6 h-27.5 overflow-hidden sm:mx-0 sm:h-auto sm:overflow-visible">
						<Image
							src={image.src}
							alt={image.alt}
							width={260}
							height={260}
							className="absolute right-0 size-52.5 -translate-y-10 object-cover select-none sm:bottom-0 sm:translate-y-1/2"
						/>
					</div>
				)}
			</div>
		</section>
	);
}

function PageBannerPill({ render, ...props }: PartProps<"span">) {
	return renderElement(
		"span",
		{
			"data-slot": "page-banner-pill",
			className:
				"inline-flex w-fit items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-sm font-medium text-white transition-colors [&_svg]:size-5 [&_svg]:shrink-0 [a]:hover:bg-black/35",
			...props,
		},
		render,
	);
}

export { PageBanner, PageBannerPill };
