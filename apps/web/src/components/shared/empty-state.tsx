import { TrayIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Typography } from "@/components/ui/typography";

export function EmptyState({
	icon,
	title = "Belum ada konten",
	desc = "Konten akan muncul di sini setelah tersedia.",
	action,
}: {
	icon?: ReactNode;
	title?: string;
	desc?: string | null;
	action?: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
			{icon ?? <TrayIcon size={80} aria-hidden className="text-secondary-700 shrink-0" />}
			<Typography variant="section" as="p" className="max-w-full min-w-0 break-words">
				{title}
			</Typography>
			{desc && (
				<Typography variant="caption" className="max-w-sm min-w-0 break-words">
					{desc}
				</Typography>
			)}
			{action}
		</div>
	);
}
