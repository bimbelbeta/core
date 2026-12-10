import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export const TRYOUT_TABS = [
	{ value: "guideline", label: "Guideline", utbkOnly: false },
	{ value: "passing-grade", label: "Passing Grade", utbkOnly: true },
	{ value: "ranking", label: "Ranking", utbkOnly: false },
	{ value: "hasil", label: "Hasil TryOut", utbkOnly: false },
] as const;

export type TryoutTab = (typeof TRYOUT_TABS)[number]["value"];

export function TryoutTabs({ level, activeTab }: { level: "tka" | "utbk"; activeTab: TryoutTab }) {
	return (
		<nav aria-label="Menu tryout" className="flex flex-wrap gap-2 sm:gap-3">
			{TRYOUT_TABS.filter((tab) => level === "utbk" || !tab.utbkOnly).map((tab) => (
				<Link
					key={tab.value}
					to="/tryout"
					search={{ level, tab: tab.value }}
					resetScroll={false}
					aria-current={tab.value === activeTab ? "page" : undefined}
					className={cn(
						"inline-flex h-10 items-center rounded-lg border px-4 text-xs shadow-xs transition-colors",
						tab.value === activeTab
							? "border-secondary-700 bg-secondary-700 text-white"
							: "border-primary-700 text-primary-700 hover:bg-primary-100 bg-white",
					)}
				>
					{tab.label}
				</Link>
			))}
		</nav>
	);
}
