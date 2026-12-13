import { ArrowLeftIcon } from "@phosphor-icons/react";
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
	const tryoutsQuery = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		enabled: data !== undefined,
		retry: false,
		meta: { skipErrorToast: true },
	});
	const isTryoutOpen = tryoutsQuery.data?.items.find((item) => item.id === data?.tryout.id)?.isOpen;

	if (isPending) {
		return (
			<div className="flex flex-col gap-4 sm:gap-10">
				<Skeleton className="h-40 w-full sm:h-45.5" />
				<div className="flex flex-col gap-2 sm:gap-5">
					<Skeleton className="h-24 w-full sm:h-31.5" />
					<Skeleton className="h-24 w-full sm:h-31.5" />
					<Skeleton className="h-24 w-full sm:h-31.5" />
				</div>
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
					<RetakeButton tryoutId={data.tryout.id} disabled={isTryoutOpen === false} withIcon />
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
