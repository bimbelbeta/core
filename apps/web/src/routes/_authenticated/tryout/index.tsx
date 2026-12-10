import { TrophyIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { EmptyState } from "@/components/shared/empty-state";
import { GuidelineActivity } from "./-components/guideline-activity";
import { PassingGradeTable } from "./-components/passing-grade-dialog";
import { ResultsActivity } from "./-components/results-activity";
import { TryoutBanner } from "./-components/tryout-banner";
import { TryoutList } from "./-components/tryout-list";
import { TryoutTabs } from "./-components/tryout-tabs";

const searchSchema = type({
	"level?": '"tka" | "utbk"',
	"tab?": '"guideline" | "daftar" | "passing-grade" | "ranking" | "hasil"',
});

export const Route = createFileRoute("/_authenticated/tryout/")({
	component: RouteComponent,
	validateSearch: (search) => searchSchema.assert(search),
});

function RouteComponent() {
	const search = Route.useSearch();
	const level = search.level ?? "utbk";
	const tab = search.tab === "passing-grade" && level === "tka" ? "guideline" : (search.tab ?? "guideline");

	return (
		<div className="flex flex-col gap-6">
			<TryoutBanner level={level} />
			<TryoutTabs level={level} activeTab={tab} />
			{tab === "guideline" && <GuidelineActivity level={level} />}
			{tab === "daftar" && <TryoutList level={level} />}
			{tab === "passing-grade" && <PassingGradeTable />}
			{tab === "ranking" && (
				<EmptyState
					icon={<TrophyIcon size={80} />}
					title="Ranking segera hadir"
					desc="Peringkatmu dibanding peserta lain akan muncul di sini setelah tryout selesai."
				/>
			)}
			{tab === "hasil" && <ResultsActivity />}
		</div>
	);
}
