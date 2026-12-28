export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

type TextPart = { type: "text" | "latex"; value: string };

/** Splits a Tiptap document, or an HTML string, into its text and formulas in reading order. */
export function getTiptapTextParts(content: unknown): TextPart[] {
	if (typeof content === "string") return [{ type: "text", value: content.replaceAll(/<[^>]*>/g, " ") }];
	if (typeof content === "number" || typeof content === "boolean") return [{ type: "text", value: String(content) }];

	const parts: TextPart[] = [];
	const collect = (node: unknown) => {
		if (typeof node === "string") parts.push({ type: "text", value: node });
		if (!isRecord(node)) return;
		if (typeof node.text === "string") parts.push({ type: "text", value: node.text });
		if ((node.type === "inlineMath" || node.type === "blockMath") && isRecord(node.attrs)) {
			if (typeof node.attrs.latex === "string") parts.push({ type: "latex", value: node.attrs.latex });
		}
		if (Array.isArray(node.content)) node.content.forEach(collect);
	};
	collect(content);
	return parts;
}

/** The plain text of a Tiptap document or HTML string. A formula counts as its LaTeX source. */
export function extractTextFromTiptap(content: unknown): string {
	return getTiptapTextParts(content)
		.map((part) => part.value)
		.join(" ")
		.trim();
}

export function hasTiptapImage(node: unknown): boolean {
	if (typeof node === "string") return /<img\b/i.test(node);
	if (typeof node !== "object" || node === null) return false;
	if ("type" in node && node.type === "image") return true;
	if ("content" in node && Array.isArray(node.content)) {
		return node.content.some(hasTiptapImage);
	}
	return false;
}

export function hasTiptapContent(content: unknown): boolean {
	return extractTextFromTiptap(content).length > 0 || hasTiptapImage(content);
}
