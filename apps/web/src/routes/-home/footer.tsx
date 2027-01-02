import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";
import { HOME_PAGE_CONTENT } from "./data";

const BACKGROUND_IMAGE = "/footer.webp";

export default function Footer() {
	return (
		<footer className="pb-safe relative overflow-hidden">
			{/* Background Image */}
			<div className="pointer-events-none absolute inset-0 opacity-20">
				<Image
					src={BACKGROUND_IMAGE}
					alt=""
					width={623}
					height={400}
					loading="lazy"
					decoding="async"
					className="absolute inset-0 size-full object-cover object-top xl:-translate-y-1/10"
				/>
			</div>

			{/* CTA Section */}
			<div className="relative z-10 flex flex-col items-center gap-8 px-4 py-20">
				<div className="flex flex-col items-center text-center">
					{/* Heading */}
					<Typography variant="display" as="h2">
						Satu <span className="text-secondary-700 font-bold">Langkah Kecil</span> Menuju
						<br className="hidden sm:block" /> Kampus <span className="text-secondary-700 font-bold">Impianmu!</span>
					</Typography>

					{/* Subheading */}
					<Typography variant="body" className="mt-2 max-w-xs md:max-w-md">
						Ribuan pesaingmu sudah mulai belajar hari ini.
						<br className="hidden sm:block" /> Jangan sampai kamu tertinggal.
					</Typography>
				</div>

				{/* CTA Button */}
				<Button render={<Link to="/login" />}>Mulai belajar</Button>

				{/* Gradient Decoration */}
			</div>

			<div className="from-primary-400 via-primary-200 pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-linear-to-t to-transparent" />

			{/* Footer Content */}
			<div className="relative z-10 px-6 pt-30 pb-10 sm:px-10">
				<Container className="justify-between sm:flex-row sm:items-end">
					<div className="flex flex-col gap-3">
						<div className="flex items-center gap-2.5">
							<Typography variant="metric" as="h3" className="w-full text-center sm:text-left">
								<span className="text-secondary-900">Bimbel</span> <span className="text-tertiary-1000">Beta</span>
							</Typography>
						</div>
						<Typography variant="body" className="text-center sm:text-left">
							PT Beta Solusi Edukasi
						</Typography>
					</div>
					<div className="mt-6 flex flex-col items-center justify-end gap-5 sm:mt-0 sm:items-end">
						<div className="flex items-center gap-4">
							{HOME_PAGE_CONTENT.footer.socials.map((social) => (
								<Button
									key={social.label}
									size="icon-sm"
									aria-label={social.label}
									className="hit-area-1"
									render={<a href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.label} />}
								>
									<social.icon />
								</Button>
							))}
						</div>
						<div className="text-neutral-1000 flex items-center gap-3 text-base">
							Dibangun bersama{" "}
							<a
								href="https://www.instagram.com/omahti_ugm"
								className="hit-area-2 transition-press flex items-center gap-2 duration-150 ease-(--ease-out) hover:opacity-80 active:scale-97 motion-reduce:transition-none"
								target="_blank"
								rel="noopener noreferrer"
							>
								<Image
									src="/omahti.svg"
									alt="OmahTI"
									width={111}
									height={15}
									sizes="60%"
									loading="lazy"
									decoding="async"
									className="h-2.5 w-auto md:h-3"
								/>
							</a>
						</div>
					</div>
				</Container>
			</div>
		</footer>
	);
}
