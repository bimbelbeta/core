import { TryoutLevelSchema } from "@bimbelbeta/contract/common/enums";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { createMeta } from "@/lib/seo-utils";
import { GuidelineActivity } from "./-components/guideline-activity";
import { PassingGradeTable } from "./-components/passing-grade-dialog";
import { ProgressActivity } from "./-components/progress-activity";
import { ResultsActivity } from "./-components/results-activity";
import { TryoutBanner } from "./-components/tryout-banner";
import { TryoutList } from "./-components/tryout-list";
import { TryoutRanking } from "./-components/tryout-ranking";
import { TryoutTabs } from "./-components/tryout-tabs";

const TabSchema = type('"guideline" | "daftar" | "passing-grade" | "ranking" | "hasil"');
const searchSchema = type({ "level?": TryoutLevelSchema, "tab?": TabSchema, "tryout?": "number" });

export const Route = createFileRoute("/_authenticated/tryout/")({
	validateSearch: (search): typeof searchSchema.infer => ({
		level: TryoutLevelSchema.allows(search.level) ? search.level : undefined,
		tab: TabSchema.allows(search.tab) ? search.tab : undefined,
		tryout: typeof search.tryout === "number" ? search.tryout : undefined,
	}),
	head: () => ({
		meta: createMeta({
			title: "Tryout",
			description: "Kerjakan tryout UTBK dan TKA serta lihat peringkat dan pembahasan di Bimbel Beta.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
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
			{tab === "ranking" && <TryoutRanking level={level} />}
			{tab === "hasil" && (
				<>
					<ProgressActivity level={level} />
					<ResultsActivity level={level} />
				</>
			)}
		</div>
	);
}
