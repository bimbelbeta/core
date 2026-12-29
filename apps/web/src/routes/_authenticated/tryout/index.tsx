import { TRYOUT_LEVELS } from "@bimbelbeta/contract/common/enum-values";
import type { TryoutLevel } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute } from "@tanstack/react-router";
import { optionalNumber, optionalOneOf } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { GuidelineActivity } from "./-components/guideline-activity";
import { PassingGradeTable } from "./-components/passing-grade-dialog";
import { ProgressActivity } from "./-components/progress-activity";
import { ResultsActivity } from "./-components/results-activity";
import { TryoutBanner } from "./-components/tryout-banner";
import { TryoutList } from "./-components/tryout-list";
import { TryoutRanking } from "./-components/tryout-ranking";
import { TryoutTabs } from "./-components/tryout-tabs";

const TRYOUT_TABS = ["guideline", "daftar", "passing-grade", "ranking", "hasil"] as const;
type TryoutTab = (typeof TRYOUT_TABS)[number];

export const Route = createFileRoute("/_authenticated/tryout/")({
	validateSearch: (search): { level?: TryoutLevel; tab?: TryoutTab; tryout?: number } => ({
		level: optionalOneOf(TRYOUT_LEVELS, search.level),
		tab: optionalOneOf(TRYOUT_TABS, search.tab),
		tryout: optionalNumber(search.tryout),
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
