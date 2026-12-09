import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";

interface DashboardMainCardProps {
	title: string;
	description: string;
	to?: string;
	href?: string;
	src: string;
}

export function DashboardMainCard({ title, description, to, href, src }: DashboardMainCardProps) {
	return (
		<Card variant="panel" className="h-full overflow-visible">
			<div className="bg-secondary-100 relative flex h-21.5 w-full justify-end overflow-visible rounded-sm p-1.5">
				<Image
					src={src}
					width={150}
					alt=""
					height={150}
					className="absolute bottom-0 left-0 h-3/2 w-auto select-none"
				/>

				<Button
					size="icon"
					aria-label={`Selengkapnya: ${title}`}
					render={(props) =>
						to ? (
							<Link {...props} to={to} />
						) : (
							<a {...props} href={href} target="_blank" rel="noopener noreferrer">
								{props.children}
							</a>
						)
					}
				>
					<ArrowRightIcon weight="bold" />
				</Button>
			</div>

			<div className="text-secondary-800 space-y-1">
				<Typography tone="primary" variant="subtitle1">
					{title}
				</Typography>
				<Typography variant="subtitle3">{description}</Typography>
			</div>
		</Card>
	);
}
