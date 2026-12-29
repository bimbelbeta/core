import { TRYOUT_LEVELS } from "@bimbelbeta/contract/common/enum-values";
import type { TryoutLevel } from "@bimbelbeta/contract/common/enum-values";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { optionalOneOf, optionalPositiveInt } from "@/lib/search-params";
import { WrongQuestions } from "./-components/wrong-questions";

export const Route = createFileRoute("/_authenticated/tryout/soal-salah")({
	component: RouteComponent,
	validateSearch: (search): { level?: TryoutLevel; attemptId?: number } => ({
		level: optionalOneOf(TRYOUT_LEVELS, search.level),
		attemptId: optionalPositiveInt(search.attemptId),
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
