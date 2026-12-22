import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

const TRYOUT_TABS = [
	{ value: "guideline", label: "Guideline", utbkOnly: false },
	{ value: "daftar", label: "Daftar Tryout", utbkOnly: false },
	{ value: "passing-grade", label: "Passing Grade", utbkOnly: true },
	{ value: "ranking", label: "Ranking", utbkOnly: false },
	{ value: "hasil", label: "Hasil TryOut", utbkOnly: false },
] as const;

type TryoutTab = (typeof TRYOUT_TABS)[number]["value"];

export function TryoutTabs({ level, activeTab }: { level: "tka" | "utbk"; activeTab: TryoutTab }) {
	return (
		<nav aria-label="Menu tryout" className="flex flex-wrap gap-2 sm:gap-3">
			{TRYOUT_TABS.flatMap((tab) => {
				if (level !== "utbk" && tab.utbkOnly) return [];
				return (
					<Button
						key={tab.value}
						variant={tab.value === activeTab ? "default" : "outline"}
						aria-current={tab.value === activeTab ? "page" : undefined}
						render={<Link to="/tryout" search={{ level, tab: tab.value }} resetScroll={false} />}
					>
						{tab.label}
					</Button>
				);
			})}
		</nav>
	);
}
