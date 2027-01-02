import { TRYOUT_LEVELS } from "@bimbelbeta/contract/common/constants";
import type { TryoutLevel } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { parseOptionalEnum, parseOptionalNumber } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { GuidelineActivity } from "./-components/guideline-activity";
import {
	PassingGradeTable,
	ProgressActivity,
	ResultsActivity,
	TryoutList,
	TryoutRanking,
} from "./-components/lazy-tryout-tabs";
import { TryoutBanner } from "./-components/tryout-banner";
import { TryoutTabs } from "./-components/tryout-tabs";

const TRYOUT_TABS = ["guideline", "daftar", "passing-grade", "ranking", "hasil"] as const;
type TryoutTab = (typeof TRYOUT_TABS)[number];

type TryoutSearchParams = {
	level?: TryoutLevel;
	tab?: TryoutTab;
	tryout?: number;
};

export const Route = createFileRoute("/_authenticated/tryout/")({
	validateSearch: (rawSearch: Record<string, unknown>): TryoutSearchParams => ({
		level: parseOptionalEnum(TRYOUT_LEVELS, rawSearch.level),
		tab: parseOptionalEnum(TRYOUT_TABS, rawSearch.tab),
		tryout: parseOptionalNumber(rawSearch.tryout),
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
			{tab !== "guideline" && (
				<Suspense fallback={<Skeleton className="h-64 w-full" />}>
					{tab === "daftar" && <TryoutList level={level} />}
					{tab === "passing-grade" && <PassingGradeTable />}
					{tab === "ranking" && <TryoutRanking level={level} />}
					{tab === "hasil" && (
						<>
							<ProgressActivity level={level} />
							<ResultsActivity level={level} />
						</>
					)}
				</Suspense>
			)}
		</div>
	);
}
