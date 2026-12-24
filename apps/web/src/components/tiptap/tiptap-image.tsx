import { ArrowClockwiseIcon, ImageBrokenIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TiptapImageProps {
	attrs: Record<string, unknown>;
	className?: string;
	/** Shown under the error message when the image fails to load. */
	errorDetail?: ReactNode;
	errorAction?: ReactNode;
}

export function TiptapImage({ attrs, className, errorDetail, errorAction }: TiptapImageProps) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	const [retryKey, setRetryKey] = useState(0);

	const src = typeof attrs.src === "string" ? attrs.src : "";
	const alt = typeof attrs.alt === "string" ? attrs.alt : "";
	const title = typeof attrs.title === "string" ? attrs.title : undefined;

	if (src && failedSrc !== src) {
		return (
			<img
				key={retryKey}
				src={src}
				alt={alt}
				title={title}
				referrerPolicy="no-referrer"
				onError={() => setFailedSrc(src)}
				className={cn("h-auto max-w-full rounded-lg", className)}
			/>
		);
	}

	return (
		<div
			role="alert"
			className="border-destructive/40 bg-destructive/5 flex flex-col gap-2 rounded-lg border p-3 text-xs"
		>
			<div className="text-destructive flex items-center gap-1.5 font-medium">
				<ImageBrokenIcon className="size-4 shrink-0" />
				<span>Gambar gagal dimuat</span>
			</div>
			{errorDetail}
			<div className="flex items-center gap-2">
				{src && (
					<Button
						type="button"
						size="xs"
						variant="outline"
						onClick={() => {
							setFailedSrc(null);
							setRetryKey((current) => current + 1);
						}}
					>
						<ArrowClockwiseIcon />
						Muat ulang
					</Button>
				)}
				{errorAction}
			</div>
		</div>
	);
}
