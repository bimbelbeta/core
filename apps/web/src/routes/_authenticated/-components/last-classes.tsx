import { ArrowRightIcon, BookOpenTextIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ContentCardSkeleton } from "@/components/classes/content-card";
import { LastContentViewedCard } from "@/components/classes/last-content-viewed-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";

export const LastClasses = () => {
	const { data, isPending, isLoadingError, error, refetch } = useQuery(orpc.subject.listRecentViews.queryOptions());

	if (isPending) {
		return (
			<section>
				<Typography variant="subtitle2" className="mb-4">
					Kelas terakhirmu
				</Typography>
				<div className="space-y-6">
					<ContentCardSkeleton index={0} />
					<ContentCardSkeleton index={1} />
				</div>
			</section>
		);
	}

	if (isLoadingError) {
		return (
			<section>
				<Typography variant="subtitle2" className="mb-4">
					Kelas terakhirmu
				</Typography>
				<Card variant="section">
					<ErrorState title="Kelas terakhirmu gagal dimuat" error={error} onRetry={refetch} />
				</Card>
			</section>
		);
	}

	if (!data || data.length === 0) {
		return (
			<section>
				<Typography variant="subtitle2" className="mb-4">
					Kelas terakhirmu
				</Typography>
				<Card variant="section">
					<EmptyState
						icon={<BookOpenTextIcon className="text-muted-foreground size-14" weight="duotone" />}
						title="Kamu belum melihat kelas apapun"
						desc={null}
						action={
							<Button render={<Link to="/classes" />}>
								Belajar sekarang <ArrowRightIcon />
							</Button>
						}
					/>
				</Card>
			</section>
		);
	}

	return (
		<section>
			<Typography variant="subtitle2" className="mb-4">
				Kelas terakhirmu
			</Typography>
			<div className="space-y-6">
				{data.map((view, index) => (
					<LastContentViewedCard
						key={view.contentId}
						subjectId={view.subjectId}
						item={{
							id: view.contentId,
							title: view.contentTitle,
							hasVideo: Boolean(view.hasVideo),
							hasNote: Boolean(view.hasNote),
							hasPracticeQuestions: Boolean(view.hasPracticeQuestions),
						}}
						index={index}
						shortName={view.subjectShortName}
					/>
				))}
			</div>
		</section>
	);
};
