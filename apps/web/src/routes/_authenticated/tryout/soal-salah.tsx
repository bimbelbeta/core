import { TRYOUT_LEVELS } from "@bimbelbeta/contract/common/constants";
import type { TryoutLevel } from "@bimbelbeta/contract/common/constants";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { parseOptionalEnum, parseOptionalPositiveInt } from "@/lib/search-params";
import { WrongQuestions } from "./-components/wrong-questions";

type WrongQuestionsSearchParams = {
	level?: TryoutLevel;
	attemptId?: number;
};

export const Route = createFileRoute("/_authenticated/tryout/soal-salah")({
	component: RouteComponent,
	validateSearch: (rawSearch: Record<string, unknown>): WrongQuestionsSearchParams => ({
		level: parseOptionalEnum(TRYOUT_LEVELS, rawSearch.level),
		attemptId: parseOptionalPositiveInt(rawSearch.attemptId),
	}),
});

function RouteComponent() {
	const { level = "utbk", attemptId } = Route.useSearch();

	return (
		<div className="flex flex-col gap-6">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={
					attemptId === undefined ? (
						<Link to="/tryout" search={{ level, tab: "hasil" }} />
					) : (
						<Link to="/tryout/results/$attemptId" params={{ attemptId: attemptId.toString() }} />
					)
				}
			>
				<ArrowLeftIcon />
				Kembali
			</Button>
			<WrongQuestions key={level} level={level} />
		</div>
	);
}
