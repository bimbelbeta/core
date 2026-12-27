import { CheckIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Highlight } from "@/components/ui/highlight";
import { Typography } from "@/components/ui/typography";
import { formatRupiah } from "@/lib/formatter";
import { HOME_PAGE_CONTENT } from "./data";

export function Pricing() {
	return (
		<Container render={<section id="harga" />} className="max-w-7xl scroll-mt-20 items-center">
			<div className="text-center *:text-pretty">
				<Typography variant="subtitle2" as="p">
					Jangan sampai menyesal pas UTBK.
				</Typography>
				<Typography variant="display" as="h2">
					Mulai Simulasi dari <Highlight variant="secondary">Sekarang</Highlight>
				</Typography>
			</div>

			<div className="space-y-6">
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					{HOME_PAGE_CONTENT.pricing.programs.map((item) => (
						<ProgramPricingCard key={item.id} {...item} />
					))}
				</div>

				<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
					{HOME_PAGE_CONTENT.pricing.tryouts.map((item) => (
						<TryoutPricingCard key={item.id} {...item} />
					))}
				</div>
			</div>
		</Container>
	);
}

type ProgramPricingProps = {
	title: string;
	price: number;
	originalPrice?: number;
	period?: string;
	features: readonly string[];
	variant?: "default" | "highlight";
};

function ProgramPricingCard({
	title,
	price,
	originalPrice,
	period,
	features,
	variant = "default",
}: ProgramPricingProps) {
	return (
		<Card variant="panel" tone="muted" className="h-full">
			<div className="mb-6">
				<Typography variant="subtitle4">{title}</Typography>

				<div className="flex flex-wrap items-center gap-x-3 tabular-nums">
					{originalPrice && (
						<del className="relative inline-block no-underline">
							<span className="sr-only">Harga awal </span>
							<Typography tone="muted" variant="display" as="span">
								{formatRupiah(originalPrice)}
							</Typography>
							<span
								aria-hidden
								className="bg-destructive pointer-events-none absolute top-1/2 left-0 h-1 w-full rotate-6"
							/>
						</del>
					)}

					<Typography variant="display" as="p" tone={variant === "highlight" ? "primary" : "default"}>
						{formatRupiah(price)}
						{period && <span className="text-base font-normal">{period}</span>}
					</Typography>
				</div>
			</div>

			<ul className="mb-6 grid flex-1 grid-cols-1 xl:grid-cols-2">
				{features.map((feature) => (
					<li key={feature} className="flex items-start gap-2">
						<CheckIcon size={16} weight="bold" className="mt-1 shrink-0" />
						<span>{feature}</span>
					</li>
				))}
			</ul>

			<div className="mt-auto">
				<Button className="w-full" render={<Link to="/register" />}>
					Daftar akun
				</Button>
			</div>
		</Card>
	);
}

type TryoutPricingProps = {
	title: string;
	price: number;
	features: readonly string[];
};

function TryoutPricingCard({ title, price, features }: TryoutPricingProps) {
	return (
		<Card variant="panel" tone="muted" className="h-full">
			<div>
				<Typography weight="medium" variant="body" as="h3">
					{title}
				</Typography>
				<Typography tabularNums variant="title" as="p">
					{formatRupiah(price)}
				</Typography>
			</div>

			<ul className="flex-1 space-y-1">
				{features.map((feature) => (
					<li key={feature} className="flex items-start gap-2 text-sm">
						<CheckIcon size={12} weight="bold" className="mt-1 shrink-0" />
						<span>{feature}</span>
					</li>
				))}
			</ul>

			<Button className="mt-auto w-full" render={<Link to="/register" />}>
				Daftar akun
			</Button>
		</Card>
	);
}
