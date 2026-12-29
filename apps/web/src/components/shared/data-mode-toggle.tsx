import { useSyncExternalStore } from "react";
import { DATA_MODES, readDataMode, subscribeDataMode, writeDataMode } from "@/lib/data-mode";
import type { DataMode } from "@/lib/data-mode";
import { queryClient } from "@/lib/orpc";

const LABELS: Record<DataMode, string> = {
	demo: "Demo data",
	worst: "Worst case",
	empty: "Empty",
	one: "One",
	huge: "1,000 rows",
};

export function DataModeToggle() {
	const mode = useSyncExternalStore(subscribeDataMode, readDataMode, () => "demo");

	return (
		<div className="bottom-safe-3 fixed inset-x-28 z-50 flex gap-0.5 overflow-x-auto rounded-full bg-neutral-200 p-0.5 font-sans text-xs shadow sm:inset-x-0 sm:mx-auto sm:w-fit">
			{DATA_MODES.map((option) => (
				<button
					key={option}
					type="button"
					aria-pressed={mode === option}
					onClick={() => {
						writeDataMode(option);
						void queryClient.resetQueries();
					}}
					className={`rounded-full px-2.5 py-1 whitespace-nowrap ${mode === option ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-600"}`}
				>
					{LABELS[option]}
				</button>
			))}
		</div>
	);
}
