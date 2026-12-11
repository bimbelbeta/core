import { type PartProps, renderElement } from "@ui-sdk/react/primitive";
import { Image } from "@unpic/react";
import type * as React from "react";
import { Typography } from "@/components/ui/typography";

type PageBannerProps = {
	title: React.ReactNode;
	description?: React.ReactNode;
	image?: { src: string; alt: string };
	children?: React.ReactNode;
};

function PageBanner({ title, description, image, children }: PageBannerProps) {
	return (
		<section
			data-slot="page-banner"
			className="rounded-default from-primary-700 to-secondary-800 relative overflow-hidden bg-linear-to-r"
		>
			<div className="grid grid-cols-1 gap-6 px-6 py-8 sm:grid-cols-3 sm:items-center sm:px-10 sm:py-10">
				<div className="relative z-10 flex flex-col gap-2 sm:col-span-2">
					<Typography tone="inverse" variant="subtitle1" as="h1">
						{title}
					</Typography>
					{description && <Typography tone="inverse">{description}</Typography>}
					{children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
				</div>
				{image && (
					<div className="relative hidden sm:block">
						<Image
							src={image.src}
							alt={image.alt}
							width={260}
							height={260}
							className="pointer-events-none absolute -right-10 -bottom-10 size-52.5 object-cover select-none"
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
