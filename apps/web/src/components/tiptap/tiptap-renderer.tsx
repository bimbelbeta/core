import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import { createTiptapExtensions } from "./extensions";
import "./tiptap-styles.css";

interface TiptapRendererProps {
	content: unknown;
	className?: string;
}

export function TiptapRenderer({ content, className }: TiptapRendererProps) {
	const editor = useEditor({
		extensions: createTiptapExtensions(false),
		editable: false,
		content: typeof content === "object" && content !== null ? content : undefined,
	});

	useEffect(() => {
		if (editor && typeof content === "object" && content !== null) {
			editor.commands.setContent(content, { emitUpdate: false });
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
}
