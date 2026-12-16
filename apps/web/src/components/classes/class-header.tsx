import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { gradeLabel } from "@/lib/formatter";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { BackButton } from "../shared/back-button";
import { Badge } from "../ui/badge";

type SubjectHeaderProps = {
	id: number;
	name: string;
	category: SubjectCategory;
	gradeLevel: number | null;
	hasViewed?: boolean;
};

export function ClassHeader({ subject }: { subject: SubjectHeaderProps }) {
	return (
		<Card variant="content">
			<div className="flex items-start justify-between gap-4">
				<BackButton to="/classes" />
				<div className="hidden gap-4.5 sm:flex">
					<Badge variant="navy">{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>
					{subject.hasViewed && <Badge variant="navy">Sudah Pernah Dibuka</Badge>}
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
