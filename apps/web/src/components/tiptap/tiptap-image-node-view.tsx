import { TrashIcon } from "@phosphor-icons/react";
import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import { TiptapImage } from "./tiptap-image";

export function TiptapImageNodeView({ node, selected, deleteNode }: NodeViewProps) {
	return (
		<NodeViewWrapper className="my-4" data-drag-handle="">
			<TiptapImage
				attrs={node.attrs}
				className={selected ? "ring-primary ring-2 ring-offset-2" : undefined}
				errorDetail={<span className="text-muted-foreground break-all">{node.attrs.src}</span>}
				errorAction={
					<Button type="button" size="xs" variant="ghost" onClick={deleteNode}>
						<TrashIcon />
						Hapus
					</Button>
				}
			/>
		</NodeViewWrapper>
	);
}
