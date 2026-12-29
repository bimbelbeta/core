import { ArrowCounterClockwiseIcon, ArrowLeftIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

import { QuestionReviewItem } from "./-components/question-review-item";
import { RetakeButton } from "./-components/retake-button";

export const Route = createFileRoute("/_authenticated/tryout/review/$attemptId/$subtestId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { attemptId: rawAttemptId, subtestId: rawSubtestId } = Route.useParams();
	const attemptId = parseRouteParamToNumber(rawAttemptId);
	const subtestId = parseRouteParamToNumber(rawSubtestId);
	const { data, isPending, error, refetch } = useQuery(
		orpc.tryout.review.queryOptions({ input: { attemptId, subtestId } }),
	);

	if (isPending) {
		return (
			<div className="flex flex-col gap-6" aria-busy>
				<Button
					variant="outline-secondary"
					className="self-start"
					render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
				>
					<ArrowLeftIcon />
					Kembali
				</Button>
				<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between" render={<header />}>
					<div className="flex min-w-0 flex-col">
						<div className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-48 sm:w-80" />
						</div>
						<div className="flex h-7.5 items-center">
							<Skeleton className="h-6 w-64 max-w-full" />
						</div>
					</div>
					<Button variant="outline-secondary" disabled className="self-start sm:self-center">
						<ArrowCounterClockwiseIcon />
						Kerjakan ulang
					</Button>
				</Card>

				<ol className="flex flex-col gap-3">
					{Array.from({ length: 5 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="flex flex-col"
						>
							<div className="flex min-h-20 w-full items-center gap-4 rounded-t-lg bg-neutral-100 px-4 py-2">
								<IndexMarker>{i + 1}</IndexMarker>
								<div className="flex min-w-0 flex-1 flex-col gap-2">
									<Skeleton className="h-4 w-full" />
									<Skeleton className="h-4 w-2/3" />
								</div>
							</div>
							<div className="flex h-11 items-center justify-between rounded-b-lg border border-t-0 bg-white px-4">
								<Skeleton className="h-3 w-20" />
							</div>
						</li>
					))}
				</ol>
			</div>
		);
	}

	if (!data) {
		return (
			<ErrorState
				title="Pembahasan gagal dimuat"
				error={error}
				onRetry={refetch}
				action={
					<Button
						variant="outline"
						size="sm"
						render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
					>
						Kembali ke hasil
					</Button>
				}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
			>
				<ArrowLeftIcon />
				Kembali
			</Button>
			<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between" render={<header />}>
				<div className="text-neutral-1000 flex min-w-0 flex-col">
					<Typography variant="body" tone="muted">
						Pembahasan {data.tryout.title || "Tryout"}
						{data.isRetake && ` · Percobaan ${data.attemptNumber} (Latihan)`}
					</Typography>
					<Typography variant="page" as="h1">
						{data.subtest.name}
					</Typography>
				</div>
				<RetakeButton
					tryoutId={data.tryout.id}
					disabled={!data.tryout.isOpen}
					withIcon
					className="self-start sm:self-center"
				/>
			</Card>

			<ol className="flex flex-col gap-3">
				{data.questions.map((question, index) => (
					<li key={question.id}>
						<QuestionReviewItem number={index + 1} question={question} />
					</li>
				))}
			</ol>
		</div>
	);
}
