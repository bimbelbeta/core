import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type MainCardAccent = "teal" | "blue" | "purple";

interface DashboardMainCardProps {
	title: string;
	description: string;
	to: "/classes" | "/tryout";
	search?: { level?: "tka" | "utbk" };
	src: string;
	accent?: MainCardAccent;
	imageClassName?: string;
}

const ACCENT_BUTTON_CLASSES: Record<MainCardAccent, string> = {
	teal: "bg-secondary-800 text-primary-foreground group-hover:bg-secondary-900",
	blue: "bg-primary-700 text-primary-foreground group-hover:bg-primary-800",
	purple: "bg-tertiary-500 text-primary-foreground group-hover:bg-tertiary-600",
};

const ACCENT_TEXT_CLASSES: Record<MainCardAccent, string> = {
	teal: "text-secondary-800",
	blue: "text-primary-700",
	purple: "text-tertiary-500",
};

export function DashboardMainCard({
	title,
	description,
	to,
	search,
	src,
	accent = "teal",
	imageClassName,
}: DashboardMainCardProps) {
	return (
		<Link to={to} search={search} className="group block">
			<Card variant="tile" className="flex flex-row items-center justify-between">
				<div className="flex flex-row items-center justify-between gap-4">
					<div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
						<div
							className={cn(
								"bg-secondary-100 relative flex h-16 w-20 shrink-0 items-end justify-center overflow-hidden rounded-lg sm:h-18 sm:w-30",
							)}
						>
							<Image
								src={src}
								width={96}
								height={72}
								alt=""
								className={cn("h-auto w-full object-contain select-none", imageClassName)}
							/>
						</div>

						<div className="min-w-0 space-y-0.5">
							<div className={ACCENT_TEXT_CLASSES[accent]}>
								<Typography variant="subtitle4" weight="bold">
									{title}
								</Typography>
							</div>
							<Typography variant="caption" tone="muted">
								{description}
							</Typography>
						</div>
					</div>

					<span
						aria-hidden
						className={cn(
							"flex size-8 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5",
							ACCENT_BUTTON_CLASSES[accent],
						)}
					>
						<ArrowRightIcon className="size-4" weight="bold" />
					</span>
				</div>
			</Card>
		</Link>
	);
}
