import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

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
					<Link
						key={tab.value}
						to="/tryout"
						search={{ level, tab: tab.value }}
						resetScroll={false}
						aria-current={tab.value === activeTab ? "page" : undefined}
						className={cn(
							"rounded-default inline-flex h-10 items-center border px-4 text-sm font-medium transition duration-150 ease-(--ease-out) active:scale-97",
							tab.value === activeTab
								? "border-secondary-700 bg-secondary-700 text-white"
								: "border-primary-300 text-primary-800 hover:bg-primary-100 bg-white",
						)}
					>
						{tab.label}
					</Link>
				);
			})}
		</nav>
	);
}
