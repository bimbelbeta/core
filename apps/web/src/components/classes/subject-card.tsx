import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { isSubjectPremium } from "@bimbelbeta/contract/common/feature-flags";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { ArrowRightIcon, LockIcon, LockKeyIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { gradeLabel } from "@/lib/formatter";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "../ui/badge";
import type { SubjectListItem } from "./classes-types";

export function SubjectCard({ subject, category }: { subject: SubjectListItem; category?: SubjectCategory }) {
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const isLocked = isSubjectPremium(subject?.order ?? 1, session.data?.user?.role, userIsPremium);
	const badges = (
		<>
			<Badge variant="navy">{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>
			{subject.hasViewed && <Badge variant="navy">Sudah Pernah Dibuka</Badge>}
		</>
	);

	return (
		<Card variant="subject" className="relative overflow-hidden">
			{isLocked && (
				<>
					<div className="absolute inset-0 z-5 bg-black/40" />
					<div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40">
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
					<Typography variant="subtitle1" weight="bold" title={subject.name} clampTwoLines>
						{subject.name}
					</Typography>
					<Typography variant="caption" tone="default">
						{gradeLabel(subject.category, subject.gradeLevel)}
					</Typography>
				</div>

				{isLocked ? (
					<div className={cn(buttonVariants({ size: "icon-md" }), "z-10 shrink-0 cursor-not-allowed opacity-50")}>
						<LockIcon size={20} weight="bold" />
					</div>
				) : (
					<div className="flex shrink-0 flex-col items-end gap-4">
						<div className="hidden gap-4.5 sm:flex">{badges}</div>

						<Link
							to="/classes/$subjectId"
							params={{ subjectId: subject.id.toString() }}
							search={category ? { category } : undefined}
							aria-label={`Buka ${subject.name}`}
							className={cn(
								buttonVariants({ size: "icon-md" }),
								"bg-secondary-700 hover:bg-secondary-800 z-10 rounded-lg",
							)}
						>
							<ArrowRightIcon size={20} weight="bold" />
						</Link>
					</div>
				)}
			</div>
		</Card>
	);
}

export function SubjectCardSkeleton() {
	return (
		<Card variant="subject" aria-hidden>
			<div className="flex justify-end sm:hidden">
				<Skeleton className="h-5.5 w-14" />
			</div>

			<div className="flex items-end justify-between gap-4 sm:items-center">
				<div className="min-w-0 flex-1 space-y-1">
					<div className="flex h-7.5 items-center">
						<Skeleton className="h-6 w-56 max-w-full" />
					</div>
					<div className="flex h-4 items-center">
						<Skeleton className="h-3 w-24" />
					</div>
				</div>

				<div className="flex shrink-0 flex-col items-end gap-4">
					<Skeleton className="hidden h-5.5 w-14 sm:block" />
					<div className={cn(buttonVariants({ size: "icon-md" }), "bg-secondary-700 rounded-lg text-white")}>
						<ArrowRightIcon size={20} weight="bold" />
					</div>
				</div>
			</div>
		</Card>
	);
}
