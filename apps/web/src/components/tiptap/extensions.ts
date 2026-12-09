import Highlight from "@tiptap/extension-highlight";
import TiptapHorizontalRule from "@tiptap/extension-horizontal-rule";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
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

export function createTiptapExtensions(editable: boolean) {
	return [
		StarterKit.configure({
			horizontalRule: false,
			link: editable
				? {
						openOnClick: false,
						enableClickSelection: true,
					}
				: {
						openOnClick: true,
						HTMLAttributes: {
							class: "text-primary-700 underline hover:text-blue-800",
						},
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
		TaskList,
		TaskItem.configure({ nested: true }),
		Superscript,
		Subscript,
		Typography,
		...(editable ? [Selection] : []),
	];
}
