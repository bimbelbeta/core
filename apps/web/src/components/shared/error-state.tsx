import { ORPCError } from "@orpc/client";
import { WarningCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { getErrorMessage } from "@/lib/error-message";

interface ErrorStateProps {
	title?: string;
	error?: Error | null;
	onRetry: () => void;
	action?: ReactNode;
}

export function ErrorState({ title = "Data gagal dimuat", error, onRetry, action }: ErrorStateProps) {
	const isPermanent = error instanceof ORPCError && error.defined && (error.status === 403 || error.status === 404);

	return (
		<Empty role="alert" className="min-h-48">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<WarningCircleIcon className="text-destructive" />
				</EmptyMedia>
				<EmptyTitle className="max-w-full min-w-0 wrap-anywhere">
					{isPermanent ? getErrorMessage(error) : title}
				</EmptyTitle>
				{!isPermanent && (
					<EmptyDescription className="max-w-full min-w-0 wrap-anywhere">{getErrorMessage(error)}</EmptyDescription>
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
		<span role="alert" className="text-destructive flex min-w-0 flex-wrap items-center gap-x-2 text-sm font-normal">
			<span className="min-w-0 wrap-anywhere">{title}</span>
			<Button variant="link" size="none" onClick={() => onRetry()}>
				Coba lagi
			</Button>
		</span>
	);
}
