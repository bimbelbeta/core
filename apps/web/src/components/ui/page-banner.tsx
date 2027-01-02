import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { Image } from "@unpic/react";
import type { ReactNode } from "react";
import { Typography } from "@/components/ui/typography";

type PageBannerProps = {
	title: ReactNode;
	description?: ReactNode;
	image?: { src: string; alt: string };
	backdrop?: string;
	children?: ReactNode;
};

function PageBanner({ title, description, image, backdrop, children }: PageBannerProps) {
	return (
		<section
			data-slot="page-banner"
			className="from-primary-500 to-secondary-400 relative overflow-hidden rounded-xl bg-linear-to-r"
		>
			{backdrop && (
				<img
					src={backdrop}
					alt=""
					decoding="async"
					className="absolute inset-y-0 right-0 hidden h-full w-1/2 mask-l-from-67% object-cover select-none sm:block"
				/>
			)}
			<div className="grid grid-cols-1 gap-6 px-6 py-8 sm:grid-cols-3 sm:items-center sm:px-10 sm:py-10">
				<div className="relative z-10 flex min-w-0 flex-col gap-2 sm:col-span-2">
					<Typography tone="inverse" variant="page" as="h1">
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
				"inline-flex w-fit items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-sm font-medium text-white transition-[color,background-color,transform] duration-150 ease-(--ease-out) [&_svg]:size-5 [&_svg]:shrink-0 [a]:hover:bg-black/35 [a]:active:scale-97",
			...props,
		},
		render,
	);
}

export { PageBanner, PageBannerPill };
