import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { Image } from "@unpic/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { HOME_PAGE_CONTENT } from "./data";

const testimonials = HOME_PAGE_CONTENT.testimonials;
const avatarPlaceholder = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=400";

const wrapIndex = (index: number) => (index + testimonials.length) % testimonials.length;

export default function Testimonial() {
	const [activeIndex, setActiveIndex] = useState(0);

	const showPrevious = () => setActiveIndex((index) => wrapIndex(index - 1));
	const showNext = () => setActiveIndex((index) => wrapIndex(index + 1));

	return (
		<section id="testimoni" className="bg-background scroll-mt-20 py-12 lg:py-20">
			<Container variant="flush" className="max-w-7xl">
				<div className="flex flex-col">
					<Typography variant="display" as="h2" weight="bold" className="text-center" data-reveal>
						Hasil Nyata dari Strategi Belajar <span className="text-secondary-700">Bimbel Beta</span>
					</Typography>

					<div className="mt-8 flex flex-wrap justify-center gap-x-10 gap-y-5 lg:mt-6 lg:gap-x-36">
						{HOME_PAGE_CONTENT.stats.map((stat, index) => (
							<div key={stat.id} data-reveal={index + 2} className="flex flex-col items-center gap-1 text-center">
								<p className="text-secondary-700 text-4xl leading-normal font-bold tabular-nums lg:text-5xl lg:leading-normal">
									{stat.value}
								</p>
								<p className="text-foreground max-w-36 text-sm lg:max-w-52 lg:text-xl lg:font-bold">{stat.desc}</p>
							</div>
						))}
					</div>

					<div
						data-reveal
						className="relative mx-auto mt-8 hidden w-full max-w-292 grid-cols-10 items-center gap-6 lg:mt-17 lg:grid"
					>
						<TestimonialSlot activeIndex={wrapIndex(activeIndex - 1)} className="col-span-3" />
						<TestimonialSlot activeIndex={activeIndex} featured className="col-span-4" />
						<TestimonialSlot activeIndex={wrapIndex(activeIndex + 1)} className="col-span-3" />

						<CarouselArrow
							direction="previous"
							onClick={showPrevious}
							className="absolute top-1/2 -left-7.5 -translate-y-1/2"
						/>
						<CarouselArrow
							direction="next"
							onClick={showNext}
							className="absolute top-1/2 -right-7.5 -translate-y-1/2"
						/>
					</div>

					<div data-reveal className="mt-8 lg:hidden">
						<TestimonialSlot activeIndex={activeIndex} featured />
						<div className="mt-3 flex justify-between">
							<CarouselArrow direction="previous" onClick={showPrevious} />
							<CarouselArrow direction="next" onClick={showNext} />
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
}

function CarouselArrow({
	direction,
	onClick,
	className,
}: {
	direction: "previous" | "next";
	onClick: () => void;
	className?: string;
}) {
	const Icon = direction === "previous" ? ArrowLeftIcon : ArrowRightIcon;

	return (
		<Button
			variant="auth"
			size="icon"
			aria-label={direction === "previous" ? "Testimoni sebelumnya" : "Testimoni berikutnya"}
			onClick={onClick}
			className={className}
		>
			<Icon className="size-5" />
		</Button>
	);
}

function TestimonialSlot({
	activeIndex,
	featured = false,
	className,
}: {
	activeIndex: number;
	featured?: boolean;
	className?: string;
}) {
	return (
		<div className={cn("grid", className)}>
			{testimonials.map((testimonial, index) => (
				<TestimonialCard
					key={testimonial.id}
					testimonial={testimonial}
					featured={featured}
					active={index === activeIndex}
				/>
			))}
		</div>
	);
}

function TestimonialCard({
	testimonial,
	featured,
	active,
}: {
	testimonial: (typeof testimonials)[number];
	featured: boolean;
	active: boolean;
}) {
	return (
		<article
			aria-hidden={!active}
			className={cn(
				"col-start-1 row-start-1 flex flex-col border transition duration-300 ease-out motion-reduce:transition-none",
				active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
				featured
					? "bg-primary-300 border-primary-400 min-h-64 gap-5.5 rounded-md p-4 lg:min-h-67 lg:rounded-lg lg:p-6"
					: "min-h-50 gap-4 rounded-sm border-neutral-200 bg-white p-4.5",
			)}
		>
			<div className={cn("flex items-center", featured ? "gap-4" : "gap-3")}>
				<Image
					src={testimonial.avatar ?? avatarPlaceholder}
					alt={`Foto ${testimonial.name || testimonial.title}`}
					width={featured ? 53 : 40}
					height={featured ? 53 : 40}
					className={cn("shrink-0 rounded-full object-cover object-top", featured ? "size-13.25" : "size-10")}
				/>
				<div>
					<p className={featured ? "text-primary-900 text-base" : "text-foreground text-xs"}>{testimonial.name}</p>
					<p className={cn("text-foreground", featured ? "text-sm" : "text-xs")}>{testimonial.title}</p>
				</div>
			</div>

			<p className={cn("text-foreground", featured ? "text-sm lg:text-base" : "text-xs leading-normal")}>
				{testimonial.desc}
			</p>
		</article>
	);
}
