import { TryoutLevelSchema } from "@bimbelbeta/contract/common/enums";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { Button } from "@/components/ui/button";
import { WrongQuestions } from "./-components/wrong-questions";

const AttemptIdSchema = type("number.integer > 0");
const searchSchema = type({ "level?": TryoutLevelSchema, "attemptId?": AttemptIdSchema });

export const Route = createFileRoute("/_authenticated/tryout/soal-salah")({
	component: RouteComponent,
	validateSearch: (search): typeof searchSchema.infer => ({
		level: TryoutLevelSchema.allows(search.level) ? search.level : undefined,
		attemptId: AttemptIdSchema.allows(search.attemptId) ? search.attemptId : undefined,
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
				<ArrowLeftIcon className="size-5" weight="bold" />
				Kembali
			</Button>
			<WrongQuestions key={level} level={level} />
		</div>
	);
}
