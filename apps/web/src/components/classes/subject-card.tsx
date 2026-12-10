import { isSubjectPremium } from "@bimbelbeta/contract/common/feature-flags";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { ArrowRightIcon, LockIcon, LockKeyIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { authClient } from "@/lib/auth-client";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import type { SubjectListItem } from "./classes-types";
import { DeleteSubjectDialog } from "./delete-subject-dialog";
import { EditSubjectDialog } from "./edit-subject-dialog";

export function SubjectCard({ subject }: { subject: SubjectListItem }) {
	const [editOpen, setEditOpen] = useState(false);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const isAdmin = useIsAdmin();
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const role = isAdmin ? "admin" : "user";
	const isPremiumSubject = isSubjectPremium(subject?.order ?? 1, role, userIsPremium);
	const isLocked = !isAdmin && isPremiumSubject;
	const gradeLabel =
		subject.category === "utbk"
			? "SMA kelas 12"
			: `${subject.category.toUpperCase()} kelas ${subject.gradeLevel ?? "-"}`;
	const badges = (
		<>
			<Badge variant="navy">{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>
			{subject.hasViewed && <Badge variant="navy">Sudah Pernah Dibuka</Badge>}
		</>
	);

	return (
		<Card variant="subject" className="relative overflow-hidden">
			{/* Lock overlay for premium content */}
			{isLocked && (
				<>
					{/* Dark overlay */}
					<div className="absolute inset-0 z-5 bg-black/40" />
					{/* Lock badge */}
					<div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 transition-opacity duration-300">
						<div className="flex items-center justify-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 backdrop-blur-sm">
							<LockKeyIcon size={16} className="text-white" weight="fill" />
							<span className="text-xs font-semibold text-white">Premium dulu yuk!</span>
						</div>
					</div>
				</>
			)}
			{!isLocked && <div className="flex justify-end gap-1 sm:hidden">{badges}</div>}

			<div className="flex items-end justify-between gap-4 sm:items-center">
				<div className="min-w-0">
					<Typography truncate variant="subtitle1" weight="bold" title={subject.name}>
						{subject.name}
					</Typography>
					<Typography variant="caption" tone="default">
						{gradeLabel}
					</Typography>
				</div>

				{isLocked ? (
					<div className={cn(buttonVariants({ size: "icon-md" }), "z-10 shrink-0 cursor-not-allowed opacity-50")}>
						<LockIcon size={20} weight="bold" />
					</div>
				) : (
					<div className="flex shrink-0 flex-col items-end gap-4">
						<div className="hidden gap-4.5 sm:flex">{badges}</div>

						<div className="flex items-center gap-1.5">
							{isAdmin && (
								<>
									<Button
										type="button"
										size="icon-md"
										variant="outline"
										aria-label={`Edit ${subject.name}`}
										onClick={() => setEditOpen(true)}
										className="z-10"
									>
										<PencilSimpleIcon size={20} weight="bold" />
									</Button>
									<Button
										type="button"
										size="icon-md"
										variant="destructive"
										aria-label={`Hapus ${subject.name}`}
										onClick={() => setDeleteOpen(true)}
										className="z-10"
									>
										<TrashIcon size={20} weight="bold" />
									</Button>
								</>
							)}
							<Link
								to={isAdmin ? "/admin/classes/$subjectId" : "/classes/$subjectId"}
								params={{ subjectId: subject.id.toString() }}
								aria-label={`Buka ${subject.name}`}
								className={cn(
									buttonVariants({ size: "icon-md" }),
									"bg-secondary-700 hover:bg-secondary-800 z-10 rounded-lg",
								)}
							>
								<ArrowRightIcon size={20} weight="bold" />
							</Link>
						</div>
					</div>
				)}
			</div>

			{/* Edit Subject Dialog */}
			<EditSubjectDialog open={editOpen} onOpenChange={setEditOpen} subject={subject} />

			{/* Delete Subject Dialog */}
			<DeleteSubjectDialog open={deleteOpen} onOpenChange={setDeleteOpen} subject={subject} />
		</Card>
	);
}
