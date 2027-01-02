import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { Image } from "@unpic/react";
import {
	Carousel,
	CarouselContent,
	CarouselIndicator,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
	CarouselViewport,
} from "@/components/ui/carousel";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { HOME_PAGE_CONTENT } from "./data";

const testimonials = HOME_PAGE_CONTENT.testimonials;
const avatarPlaceholder = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=400";

export default function Testimonial() {
	return (
		<section id="testimoni" className="bg-background scroll-mt-20 py-12 lg:py-20">
			<Container variant="flush" className="max-w-7xl">
				<div className="flex flex-col">
					<Typography variant="display" as="h2" weight="bold" className="text-center">
						Hasil Nyata dari Strategi Belajar <span className="text-secondary-700">Bimbel Beta</span>
					</Typography>

					<div className="mt-8 flex flex-wrap justify-center gap-x-10 gap-y-5 lg:mt-6 lg:gap-x-36">
						{HOME_PAGE_CONTENT.stats.map((stat) => (
							<div key={stat.id} className="flex flex-col items-center gap-1 text-center">
								<p className="text-secondary-700 text-4xl leading-normal font-bold tabular-nums lg:text-5xl lg:leading-normal">
									{stat.value}
								</p>
								<p className="text-foreground max-w-36 text-sm lg:max-w-52 lg:text-xl lg:font-bold">{stat.desc}</p>
							</div>
						))}
					</div>

					<Carousel
						aria-label="Testimoni siswa"
						aria-roledescription="karusel"
						align="center"
						defaultPage={2}
						slidesPerPage={1}
						loop
						className="mx-auto mt-8 max-w-292 lg:mt-16"
					>
						<CarouselViewport>
							<CarouselContent>
								{testimonials.map((testimonial) => (
									<CarouselItem
										key={testimonial.id}
										aria-roledescription="slide"
										className="group/slide w-full lg:w-1/2"
									>
										<TestimonialCard testimonial={testimonial} />
									</CarouselItem>
								))}
							</CarouselContent>
						</CarouselViewport>

						<div className="mt-4 flex items-center justify-between lg:mt-6 lg:justify-center">
							<CarouselPrevious
								aria-label="Testimoni sebelumnya"
								className="hit-area-1 lg:absolute lg:top-1/2 lg:left-0 lg:-mt-4 lg:-translate-y-1/2"
							>
								<ArrowLeftIcon className="size-5" />
							</CarouselPrevious>

							<CarouselIndicatorGroup aria-label="Pilih testimoni">
								{testimonials.map((testimonial, index) => (
									<CarouselIndicator
										key={testimonial.id}
										page={index + 1}
										aria-label={`Lihat testimoni ${index + 1}`}
									/>
								))}
							</CarouselIndicatorGroup>

							<CarouselNext
								aria-label="Testimoni berikutnya"
								className="hit-area-1 lg:absolute lg:top-1/2 lg:right-0 lg:-mt-4 lg:-translate-y-1/2"
							>
								<ArrowRightIcon className="size-5" />
							</CarouselNext>
						</div>
					</Carousel>
				</div>
			</Container>
		</section>
	);
}

function TestimonialCard({ testimonial }: { testimonial: (typeof testimonials)[number] }) {
	return (
		<article
			className={cn(
				"flex min-h-64 min-w-0 flex-col gap-5 rounded-xl border bg-white p-5 transition-colors duration-200 ease-(--ease-out) motion-reduce:transition-none lg:min-h-67 lg:rounded-lg lg:p-6",
				"group-data-active/slide:bg-primary-300 group-data-active/slide:border-primary-400",
			)}
		>
			<div className="flex min-w-0 items-center gap-4">
				<Image
					src={testimonial.avatar ?? avatarPlaceholder}
					alt={`Foto ${testimonial.name || testimonial.title}`}
					width={53}
					height={53}
					loading="lazy"
					decoding="async"
					className="bg-primary-100 size-12 shrink-0 rounded-full object-cover object-top lg:size-13.25"
				/>
				<div className="min-w-0 flex-1">
					{testimonial.name && (
						<p className="text-foreground group-data-active/slide:text-primary-900 text-sm font-medium break-words lg:text-base">
							{testimonial.name}
						</p>
					)}
					<p className="text-foreground text-xs break-words lg:text-sm">{testimonial.title}</p>
				</div>
			</div>

			<p className="text-foreground text-sm leading-normal break-words lg:text-base">{testimonial.desc}</p>
		</article>
	);
}
