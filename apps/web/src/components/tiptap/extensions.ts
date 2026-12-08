import Highlight from "@tiptap/extension-highlight";
import TiptapHorizontalRule from "@tiptap/extension-horizontal-rule";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { Typography } from "@tiptap/extension-typography";
import { Selection } from "@tiptap/extensions";
import { mergeAttributes } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

const HorizontalRule = TiptapHorizontalRule.extend({
	renderHTML() {
		return ["div", mergeAttributes(this.options.HTMLAttributes, { "data-type": this.name }), ["hr"]];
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
		Image.configure({
			HTMLAttributes: {
				class: "max-w-full h-auto rounded-lg",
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
