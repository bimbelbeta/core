import { ArrowLeftIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { Button } from "@/components/ui/button";
import { WrongQuestions } from "./-components/wrong-questions";

const searchSchema = type({ "level?": '"tka" | "utbk"', "attemptId?": "number.integer > 0" });

export const Route = createFileRoute("/_authenticated/tryout/soal-salah")({
	component: RouteComponent,
	validateSearch: (search) => searchSchema.assert(search),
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
