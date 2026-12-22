import { ORPCError } from "@orpc/client";
import { WarningCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

interface ErrorStateProps {
	title?: string;
	error?: Error | null;
	onRetry: () => void;
	action?: ReactNode;
}

export function ErrorState({ title = "Data gagal dimuat", error, onRetry, action }: ErrorStateProps) {
	const clientError = error instanceof ORPCError && error.defined && error.status < 500 ? error : null;
	const isPermanent = clientError?.status === 403 || clientError?.status === 404;

	return (
		<Empty role="alert" className="min-h-48">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<WarningCircleIcon className="text-destructive" />
				</EmptyMedia>
				<EmptyTitle>{isPermanent ? clientError?.message : title}</EmptyTitle>
				{!isPermanent && (
					<EmptyDescription>{clientError?.message ?? "Periksa koneksi internet lalu coba lagi."}</EmptyDescription>
				)}
			</EmptyHeader>
			{(!isPermanent || action) && (
				<div className="flex flex-wrap justify-center gap-2">
					{action}
					{!isPermanent && (
						<Button size="sm" onClick={() => onRetry()}>
							Coba lagi
						</Button>
					)}
				</div>
			)}
		</Empty>
	);
}

export function InlineError({ title = "Gagal dimuat", onRetry }: { title?: string; onRetry: () => void }) {
	return (
		<span role="alert" className="text-destructive flex flex-wrap items-center gap-x-2 text-sm font-normal">
			{title}
			<Button variant="link" size="none" onClick={() => onRetry()}>
				Coba lagi
			</Button>
		</span>
	);
}
