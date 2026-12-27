import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { isSubjectPremium } from "@bimbelbeta/contract/common/feature-flags";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { ArrowRightIcon, LockIcon, LockKeyIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { gradeLabel } from "@/lib/formatter";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { Badge } from "../ui/badge";
import type { SubjectListItem } from "./classes-types";

export function SubjectCard({ subject, category }: { subject: SubjectListItem; category?: SubjectCategory }) {
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const isLocked = isSubjectPremium(subject?.order ?? 1, session.data?.user?.role, userIsPremium);
	const badges = (
		<>
			<Badge variant="navy">{SUBJECT_CATEGORY_LABELS[subject.category]}</Badge>
			{subject.hasViewed && <Badge variant="navy">Sudah dibuka</Badge>}
		</>
	);

	return (
		<Card variant="subject" className="relative overflow-hidden">
			{isLocked && (
				<Link
					to="/premium"
					aria-label={`Upgrade ke Premium untuk membuka ${subject.name}`}
					className="group/lock absolute inset-0 z-10 flex items-center justify-center bg-black/55 transition-colors duration-150 ease-(--ease-out) hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset"
				>
					<span className="flex items-center justify-center gap-1.5 rounded-full bg-black/70 px-3.5 py-1.5 backdrop-blur-sm transition-transform duration-150 ease-(--ease-out) group-active/lock:scale-95">
						<LockKeyIcon size={16} className="text-white" weight="fill" />
						<span className="text-xs font-semibold text-white">Buka dengan Premium</span>
					</span>
				</Link>
			)}
			{!isLocked && <div className="flex justify-end gap-1 sm:hidden">{badges}</div>}

			<div className="flex items-end justify-between gap-4 sm:items-center">
				<div className="min-w-0">
					<Typography variant="subtitle1" weight="bold" title={subject.name} clampTwoLines>
						{isLocked ? (
							subject.name
						) : (
							<Link
								to="/classes/$subjectId"
								params={{ subjectId: subject.id.toString() }}
								search={category ? { category } : undefined}
								className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-inset"
							>
								{subject.name}
							</Link>
						)}
					</Typography>
					<Typography variant="caption" tone="default">
						{gradeLabel(subject.category, subject.gradeLevel)}
					</Typography>
				</div>

				{isLocked ? (
					<div inert className="z-10 shrink-0 opacity-50">
						<Button size="icon-md" aria-label="Terkunci">
							<LockIcon size={20} weight="bold" />
						</Button>
					</div>
				) : (
					<div className="flex shrink-0 flex-col items-end gap-4">
						<div className="hidden gap-4.5 sm:flex">{badges}</div>

						<Button size="icon-md" aria-hidden tabIndex={-1} className="pointer-events-none">
							<ArrowRightIcon size={20} weight="bold" />
						</Button>
					</div>
				)}
			</div>
		</Card>
	);
}

export function SubjectCardSkeleton() {
	return (
		<Card variant="subject" aria-hidden inert>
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
					<Button size="icon-md" aria-label="Buka kelas">
						<ArrowRightIcon size={20} weight="bold" />
					</Button>
				</div>
			</div>
		</Card>
	);
}
