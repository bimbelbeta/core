import { CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useMutationState } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/error-message";

export function AdminSaveStatus() {
	const pathname = useLocation({ select: (location) => location.pathname });
	return <SaveStatus key={pathname} />;
}

function SaveStatus() {
	const [openedAt] = useState(() => Date.now());
	const saves = useMutationState({
		filters: { predicate: ({ meta, state }) => meta?.showsSaveStatus === true && state.submittedAt >= openedAt },
		select: ({ state }) => ({ status: state.status, error: state.error }),
	});
	const lastSave = saves.at(-1);
	const status = saves.some((save) => save.status === "pending") ? "pending" : lastSave?.status;
	const errorMessage = status === "error" ? `Gagal disimpan. ${getErrorMessage(lastSave?.error)}` : undefined;

	return (
		<output
			className={
				status === "error"
					? "text-muted-foreground flex max-w-80 min-w-0 items-center gap-1.5 text-xs whitespace-nowrap"
					: "text-muted-foreground flex min-w-0 shrink-0 items-center gap-1.5 text-xs whitespace-nowrap"
			}
		>
			{status === "pending" && (
				<>
					<Spinner className="size-3.5 shrink-0" />
					Menyimpan…
				</>
			)}
			{status === "success" && (
				<>
					<CheckIcon className="size-3.5 shrink-0" />
					Tersimpan
				</>
			)}
			{status === "error" && (
				<span
					title={errorMessage}
					className="text-destructive bg-sidebar flex min-w-0 items-center gap-1.5 max-sm:absolute max-sm:inset-y-0 max-sm:right-0 max-sm:left-16 max-sm:pr-4"
				>
					<WarningCircleIcon className="size-3.5 shrink-0" />
					<span className="min-w-0 truncate">{errorMessage}</span>
				</span>
			)}
		</output>
	);
}
