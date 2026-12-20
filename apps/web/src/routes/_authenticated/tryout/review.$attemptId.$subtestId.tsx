import { ArrowCounterClockwiseIcon, ArrowLeftIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import ErrorComponent from "@/components/shared/error";
import { Button } from "@/components/ui/button";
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
	const { data, isPending, error } = useQuery(orpc.tryout.review.queryOptions({ input: { attemptId, subtestId } }));

	if (isPending) {
		return (
			<div className="flex flex-col gap-4 sm:gap-10" aria-busy>
				<header className="flex flex-col gap-4.5 rounded-lg border border-neutral-400 bg-white px-5.5 pt-5.5 pb-7.5 sm:gap-5.5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Button
							variant="outline-secondary"
							render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
						>
							<ArrowLeftIcon className="size-5" />
							Kembali
						</Button>
						<Button variant="outline-secondary" disabled className="max-sm:flex-1">
							<ArrowCounterClockwiseIcon className="size-4" weight="bold" />
							Kerjakan Ulang
						</Button>
					</div>
					<div className="flex flex-col">
						<div className="flex h-4 items-center sm:h-7.5">
							<Skeleton className="h-3 w-48 sm:h-5 sm:w-80" />
						</div>
						<div className="flex h-7.5 items-center">
							<Skeleton className="h-6 w-64 max-w-full" />
						</div>
					</div>
				</header>

				<ol className="flex flex-col gap-2 sm:gap-5">
					{Array.from({ length: 5 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="flex min-h-20.25 w-full items-center gap-4.5 rounded-lg bg-neutral-100 px-4 py-2"
						>
							<span className="text-neutral-1000 flex h-10 w-10.25 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-white text-xl font-bold tabular-nums">
								{i + 1}
							</span>
							<div className="flex min-w-0 flex-1 flex-col gap-2">
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-2/3" />
							</div>
						</li>
					))}
				</ol>
			</div>
		);
	}

	if (error || !data) {
		return <ErrorComponent error={error} />;
	}

	return (
		<div className="flex flex-col gap-4 sm:gap-10">
			<header className="flex flex-col gap-4.5 rounded-lg border border-neutral-400 bg-white px-5.5 pt-5.5 pb-7.5 sm:gap-5.5">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Button
						variant="outline-secondary"
						render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
					>
						<ArrowLeftIcon className="size-5" />
						Kembali
					</Button>
					<RetakeButton tryoutId={data.tryout.id} disabled={!data.tryout.isOpen} withIcon />
				</div>
				<div className="text-neutral-1000 flex flex-col">
					<p className="text-xs sm:text-xl sm:leading-7.5 sm:font-bold">
						Review Hasil {data.tryout.title || "Tryout"}
						{data.isRetake && ` · Percobaan ${data.attemptNumber} (Latihan)`}
					</p>
					<Typography variant="subtitle1" as="h1">
						{data.subtest.name}
					</Typography>
				</div>
			</header>

			<ol className="flex flex-col gap-2 sm:gap-5">
				{data.questions.map((question, index) => (
					<li key={question.id}>
						<QuestionReviewItem number={index + 1} question={question} />
					</li>
				))}
			</ol>
		</div>
	);
}
