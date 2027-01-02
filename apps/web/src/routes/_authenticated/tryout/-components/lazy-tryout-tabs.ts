import { lazy } from "react";

const loadTryoutList = () => import("./tryout-list");
const loadPassingGradeDialog = () => import("./passing-grade-dialog");
const loadTryoutRanking = () => import("./tryout-ranking");
const loadProgressActivity = () => import("./progress-activity");
const loadResultsActivity = () => import("./results-activity");

export const TryoutList = lazy(() => loadTryoutList().then((module) => ({ default: module.TryoutList })));
export const PassingGradeTable = lazy(() =>
	loadPassingGradeDialog().then((module) => ({ default: module.PassingGradeTable })),
);
export const TryoutRanking = lazy(() => loadTryoutRanking().then((module) => ({ default: module.TryoutRanking })));
export const ProgressActivity = lazy(() =>
	loadProgressActivity().then((module) => ({ default: module.ProgressActivity })),
);
export const ResultsActivity = lazy(() =>
	loadResultsActivity().then((module) => ({ default: module.ResultsActivity })),
);

export function prefetchTryoutTab(tab: string) {
	switch (tab) {
		case "daftar":
			void loadTryoutList();
			break;
		case "passing-grade":
			void loadPassingGradeDialog();
			break;
		case "ranking":
			void loadTryoutRanking();
			break;
		case "hasil":
			void loadProgressActivity();
			void loadResultsActivity();
			break;
	}
}
