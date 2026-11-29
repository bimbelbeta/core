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

	return (
		<Card variant="panel" className="relative h-auto overflow-hidden">
			<div className="flex h-full justify-between pb-5">
				<div className="my-auto space-y-4">
					<BackButton to={isAdmin ? "/admin/classes" : "/classes"} />
					<div>
						<Typography variant="title" as="h3">
							{subject?.name}
						</Typography>

						{subject.category === "utbk" ? (
							<Typography variant="body">SMA Kelas 12</Typography>
						) : (
							<Typography variant="body">
								<span className="uppercase">{subject.category}</span> Kelas {subject.gradeLevel ?? "-"}
							</Typography>
						)}
					</div>
				</div>

				<div className="flex flex-col items-end justify-between gap-y-4.5">
					<div className="space-x-3">
						{subject?.category && <Badge>{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>}
						{subject.hasViewed && <Badge>Sudah Pernah Dibuka</Badge>}
					</div>
				</div>
			</div>
		</Card>
	);
}
