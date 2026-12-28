import Highlight from "@tiptap/extension-highlight";
import TiptapHorizontalRule from "@tiptap/extension-horizontal-rule";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { BlockMath, InlineMath } from "@tiptap/extension-mathematics";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { Typography } from "@tiptap/extension-typography";
import { Selection } from "@tiptap/extensions";
import { mergeAttributes, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TiptapImageNodeView } from "./tiptap-image-node-view";

const HorizontalRule = TiptapHorizontalRule.extend({
	renderHTML() {
		return ["div", mergeAttributes(this.options.HTMLAttributes, { "data-type": this.name }), ["hr"]];
	},
});

const TiptapImage = Image.extend({
	addNodeView() {
		return ReactNodeViewRenderer(TiptapImageNodeView);
	},
});

export const TIPTAP_EXTENSIONS = [
	StarterKit.configure({
		horizontalRule: false,
		link: {
			openOnClick: false,
			enableClickSelection: true,
		},
	}),
	HorizontalRule,
	Highlight.configure({ multicolor: true }),
	TextAlign.configure({ types: ["heading", "paragraph"] }),
	TiptapImage.configure({
		HTMLAttributes: {
			class: "max-w-full h-auto rounded-lg",
			referrerpolicy: "no-referrer",
		},
	}),
	InlineMath.configure({ katexOptions: { throwOnError: false } }),
	BlockMath.configure({ katexOptions: { displayMode: true, throwOnError: false } }),
	TaskList,
	TaskItem.configure({ nested: true }),
	Superscript,
	Subscript,
	Typography,
	Selection,
];
