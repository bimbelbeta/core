import { CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useMutationState } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";

export function AdminSaveStatus() {
	const pathname = useLocation({ select: (location) => location.pathname });
	return <SaveStatus key={pathname} />;
}

function SaveStatus() {
	const [openedAt] = useState(() => Date.now());
	const saves = useMutationState({
		filters: { predicate: ({ meta, state }) => meta?.showsSaveStatus === true && state.submittedAt >= openedAt },
		select: ({ state }) => state.status,
	});
	const status = saves.includes("pending") ? "pending" : saves.at(-1);

	return (
		<output className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-xs">
			{status === "pending" && (
				<>
					<Spinner className="size-3.5" />
					Menyimpan…
				</>
			)}
			{status === "success" && (
				<>
					<CheckIcon className="size-3.5" />
					Tersimpan
				</>
			)}
			{status === "error" && (
				<span className="text-destructive flex items-center gap-1.5">
					<WarningCircleIcon className="size-3.5" />
					Gagal disimpan
				</span>
			)}
		</output>
	);
}
