import { ArrowLeftIcon, CaretLeftIcon, CheckIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";

interface AuthShellProps {
	backTo: "/" | "/login";
	children: ReactNode;
}

export function AuthShell({ backTo, children }: AuthShellProps) {
	return (
		<main
			id="main-content"
			className="from-primary-300 to-primary-600 pt-safe-6 relative isolate flex min-h-dvh w-full flex-col items-center justify-end bg-linear-to-r md:justify-center md:bg-none md:px-8 md:py-12"
		>
			<div className="mb-auto w-full px-4 md:mb-6 md:max-w-5xl md:px-0">
				<Link
					to={backTo}
					aria-label="Kembali"
					className="transition-press inline-flex size-11 items-center justify-center rounded-full bg-white/25 text-white duration-150 ease-(--ease-out) hover:bg-white/35 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:scale-95 motion-reduce:transition-none md:hidden"
				>
					<CaretLeftIcon weight="bold" className="size-5" />
				</Link>
				<Button variant="outline-primary" className="hidden md:inline-flex" render={<Link to={backTo} />}>
					<ArrowLeftIcon />
					Kembali
				</Button>
			</div>
			{children}
		</main>
	);
}

interface AuthCardProps {
	panel: {
		title: string;
		description: string;
		highlights: readonly string[];
	};
	mobileTitle: {
		lead: string;
		rest: string;
	};
	mobileDescription?: string;
	title: string;
	description: string;
	children: ReactNode;
}

export function AuthCard({ panel, mobileTitle, mobileDescription, title, description, children }: AuthCardProps) {
	return (
		<div className="relative mt-28 w-full md:mt-0 md:max-w-5xl [@media(max-height:700px)]:mt-4">
			<div className="pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-full md:hidden [@media(max-height:700px)]:hidden">
				<Image
					src="/images/tos.webp"
					alt=""
					width={180}
					height={135}
					decoding="async"
					className="aspect-4/3 h-auto max-h-34 w-auto translate-y-6 object-contain object-bottom"
				/>
			</div>

			<Card variant="auth" className="relative z-10 w-full overflow-hidden">
				<div className="grid flex-1 md:grid-cols-12">
					<AuthHighlightPanel {...panel} />

					<div className="pb-safe-6 flex flex-col justify-start px-6 pt-12 sm:px-8 md:col-span-7 md:justify-center md:p-10">
						<div className="flex flex-col items-center gap-1.5 pb-3 text-center md:items-start md:text-left">
							<Typography tone="primary" variant="display" as="h1" weight="bold">
								<span className="block md:hidden">
									<span className="text-neutral-1000">{mobileTitle.lead}</span> {mobileTitle.rest}
								</span>
								<span className="text-secondary-1000 text-page-title hidden font-bold md:block">{title}</span>
							</Typography>
							{mobileDescription && <Typography className="md:hidden">{mobileDescription}</Typography>}
							<Typography tone="muted" className="hidden md:block">
								{description}
							</Typography>
						</div>
						{children}
					</div>
				</div>
			</Card>
		</div>
	);
}

function AuthHighlightPanel({ title, description, highlights }: AuthCardProps["panel"]) {
	return (
		<div className="from-primary-300 to-primary-600 hidden min-w-0 flex-col justify-between bg-linear-to-b p-10 pb-0 text-white md:col-span-5 md:flex">
			<div>
				<p className="text-lg font-bold tracking-tight">Bimbel Beta</p>
				<Typography as="h2" variant="display" weight="bold" className="mt-8">
					{title}
				</Typography>
				<Typography tone="inverse" className="mt-3">
					{description}
				</Typography>
				<ul className="mt-8 space-y-4 text-sm">
					{highlights.map((item) => (
						<li key={item} className="flex items-center gap-3">
							<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
								<CheckIcon weight="bold" className="size-3" />
							</span>
							<span>{item}</span>
						</li>
					))}
				</ul>
			</div>
			<div className="mt-8 flex w-full justify-center">
				<Image
					src="/images/tos.webp"
					alt=""
					layout="fullWidth"
					decoding="async"
					className="block aspect-4/3 h-auto w-full translate-y-6 scale-125 object-cover object-bottom"
				/>
			</div>
		</div>
	);
}

export function AuthAlternateLink({
	prompt,
	to,
	label,
}: {
	prompt: string;
	to: "/login" | "/register";
	label: string;
}) {
	return (
		<Typography className="mt-6 text-center">
			{prompt}{" "}
			<Link to={to} className="text-primary inline-block py-1 font-bold hover:underline active:opacity-75">
				{label}
			</Link>
		</Typography>
	);
}
