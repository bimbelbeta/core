import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type MainCardAccent = "teal" | "blue" | "purple";

interface DashboardMainCardProps {
	title: string;
	description: string;
	to: "/classes" | "/tryout";
	search?: { level?: TryoutLevel };
	src: string;
	accent: MainCardAccent;
	imageClassName: string;
}

const ACCENT_BUTTON_CLASSES: Record<MainCardAccent, string> = {
	teal: "bg-secondary-800 group-hover:bg-secondary-900",
	blue: "bg-primary-700 group-hover:bg-primary-800",
	purple: "bg-tertiary-500 group-hover:bg-tertiary-600",
};

const ACCENT_TEXT_CLASSES: Record<MainCardAccent, string> = {
	teal: "text-secondary-800",
	blue: "text-primary-800",
	purple: "text-tertiary-500",
};

export function DashboardMainCard({
	title,
	description,
	to,
	search,
	src,
	accent,
	imageClassName,
}: DashboardMainCardProps) {
	return (
		<Link
			to={to}
			search={search}
			className="group block h-full transition-transform duration-150 ease-(--ease-out) active:scale-99"
		>
			<Card variant="tile" className="h-full items-center">
				<div className="bg-primary-100 relative h-20 w-24 shrink-0 self-stretch overflow-hidden rounded-lg sm:h-auto sm:min-h-22 sm:w-36">
					<img
						src={src}
						width={640}
						height={480}
						decoding="async"
						alt=""
						className={cn("absolute max-w-none select-none", imageClassName)}
					/>
				</div>

				<div className="min-w-0 flex-1 space-y-1.5">
					<div className={ACCENT_TEXT_CLASSES[accent]}>
						<Typography variant="section" weight="bold">
							{title}
						</Typography>
					</div>
					<div className="max-w-65">
						<Typography variant="caption" tone="muted">
							{description}
						</Typography>
					</div>
				</div>

				<span
					aria-hidden
					className={cn(
						"text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full shadow-xs transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5 sm:size-10",
						ACCENT_BUTTON_CLASSES[accent],
					)}
				>
					<ArrowRightIcon className="size-4" weight="bold" />
				</span>
			</Card>
		</Link>
	);
}
