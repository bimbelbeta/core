import { EditorContent, useEditor } from "@tiptap/react";
import { memo, useEffect, useRef } from "react";
import { createTiptapExtensions } from "./extensions";
import "./tiptap-styles.css";

const READONLY_EXTENSIONS = createTiptapExtensions(false);

interface TiptapRendererProps {
	content: unknown;
	className?: string;
}

function normalizeContent(content: unknown) {
	if (typeof content === "string") return content;
	if (typeof content === "object" && content !== null) return content;
	return undefined;
}

export const TiptapRenderer = memo(function TiptapRenderer({ content, className }: TiptapRendererProps) {
	const appliedContentRef = useRef(content);
	const editor = useEditor({
		extensions: READONLY_EXTENSIONS,
		editable: false,
		content: normalizeContent(content),
	});

	useEffect(() => {
		if (!editor || appliedContentRef.current === content) return;
		appliedContentRef.current = content;
		const next = normalizeContent(content);
		if (next !== undefined) {
			editor.commands.setContent(next, { emitUpdate: false });
		}
	}, [editor, content]);

	if (!editor) {
		return null;
	}

	return (
		<div className={className}>
			<EditorContent editor={editor} />
		</div>
	);
});
