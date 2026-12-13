import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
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
	const isAdmin = useIsAdmin();
	const gradeLabel =
		subject.category === "utbk"
			? "SMA kelas 12"
			: `${subject.category.toUpperCase()} kelas ${subject.gradeLevel ?? "-"}`;

	return (
		<Card variant="content">
			<div className="flex items-start justify-between gap-4">
				<BackButton to={isAdmin ? "/admin/classes" : "/classes"} />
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
					{gradeLabel}
				</Typography>
			</div>
		</Card>
	);
}
