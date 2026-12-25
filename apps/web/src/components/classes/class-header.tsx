import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { gradeLabel } from "@/lib/formatter";
import { getLastSearch } from "@/lib/last-search";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { Badge } from "../ui/badge";

type SubjectHeaderProps = {
	id: number;
	name: string;
	category: SubjectCategory;
	gradeLevel: number | null;
	hasViewed?: boolean;
};

function ClassBackButton({ category }: { category?: SubjectCategory }) {
	return (
		<Button
			variant="outline-secondary"
			render={<Link to="/classes" search={getLastSearch("/classes") ?? (category ? { category } : undefined)} />}
		>
			<ArrowLeftIcon weight="bold" />
			Kembali ke kelas
		</Button>
	);
}

export function ClassHeader({ subject, category }: { subject: SubjectHeaderProps; category?: SubjectCategory }) {
	return (
		<Card variant="content">
			<div className="flex items-start justify-between gap-4">
				<ClassBackButton category={category} />
				<div className="hidden gap-4.5 sm:flex">
					<Badge variant="navy">{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>
					{subject.hasViewed && <Badge variant="navy">Sudah dibuka</Badge>}
				</div>
			</div>

			<div className="sm:px-2.5">
				<Typography variant="subtitle1" weight="bold" as="h1">
					{subject.name}
				</Typography>
				<Typography variant="caption" tone="default">
					{gradeLabel(subject.category, subject.gradeLevel)}
				</Typography>
			</div>
		</Card>
	);
}

export function ClassHeaderSkeleton({ category }: { category?: SubjectCategory }) {
	return (
		<Card variant="content">
			<div className="flex items-start justify-between gap-4">
				<ClassBackButton category={category} />
				<Skeleton className="hidden h-5.5 w-14 sm:block" />
			</div>

			<div className="space-y-0 sm:px-2.5">
				<div className="flex h-7.5 items-center">
					<Skeleton className="h-6 w-72 max-w-full" />
				</div>
				<div className="flex h-4 items-center">
					<Skeleton className="h-3 w-24" />
				</div>
			</div>
		</Card>
	);
}
