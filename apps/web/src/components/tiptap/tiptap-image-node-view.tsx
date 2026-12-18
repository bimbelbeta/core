import { ArrowClockwiseIcon, ImageBrokenIcon, TrashIcon } from "@phosphor-icons/react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function TiptapImageNodeView({ node, selected, editor, deleteNode }: NodeViewProps) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	const [retryKey, setRetryKey] = useState(0);

	const src = typeof node.attrs.src === "string" ? node.attrs.src : "";
	const alt = typeof node.attrs.alt === "string" ? node.attrs.alt : "";
	const title = typeof node.attrs.title === "string" ? node.attrs.title : undefined;
	const hasError = !src || failedSrc === src;

	return (
		<NodeViewWrapper className="my-4" data-drag-handle="">
			{hasError ? (
				<div
					role="alert"
					className="border-destructive/40 bg-destructive/5 flex flex-col gap-2 rounded-lg border p-3 text-xs"
				>
					<div className="text-destructive flex items-center gap-1.5 font-medium">
						<ImageBrokenIcon className="size-4 shrink-0" />
						<span>Gambar gagal dimuat</span>
					</div>
					{editor.isEditable && src && <span className="text-muted-foreground break-all">{src}</span>}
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
						{editor.isEditable && (
							<Button type="button" size="xs" variant="ghost" onClick={deleteNode}>
								<TrashIcon />
								Hapus
							</Button>
						)}
					</div>
				</div>
			) : (
				<img
					key={retryKey}
					src={src}
					alt={alt}
					title={title}
					referrerPolicy="no-referrer"
					onError={() => setFailedSrc(src)}
					className={cn(
						"h-auto max-w-full rounded-lg",
						selected && editor.isEditable && "ring-primary ring-2 ring-offset-2",
					)}
				/>
			)}
		</NodeViewWrapper>
	);
}
