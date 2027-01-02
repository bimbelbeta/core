import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { prefetchTryoutTab } from "./lazy-tryout-tabs";

const TRYOUT_TABS = [
	{ value: "guideline", label: "Guideline", utbkOnly: false },
	{ value: "daftar", label: "Tryout", utbkOnly: false },
	{ value: "passing-grade", label: "Passing grade", utbkOnly: true },
	{ value: "ranking", label: "Ranking", utbkOnly: false },
	{ value: "hasil", label: "Hasil tryout", utbkOnly: false },
] as const;

type TryoutTab = (typeof TRYOUT_TABS)[number]["value"];

export function TryoutTabs({ level, activeTab }: { level: TryoutLevel; activeTab: TryoutTab }) {
	return (
		<nav aria-label="Menu tryout" className="flex flex-wrap gap-2 sm:gap-3">
			{TRYOUT_TABS.flatMap((tab) => {
				if (level !== "utbk" && tab.utbkOnly) return [];
				return (
					<Button
						key={tab.value}
						variant={tab.value === activeTab ? "default" : "choice"}
						aria-current={tab.value === activeTab ? "page" : undefined}
						onMouseEnter={() => prefetchTryoutTab(tab.value)}
						onFocus={() => prefetchTryoutTab(tab.value)}
						render={<Link to="/tryout" search={{ level, tab: tab.value }} resetScroll={false} />}
					>
						{tab.label}
					</Button>
				);
			})}
		</nav>
	);
}
