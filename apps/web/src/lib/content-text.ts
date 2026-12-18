export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extracts plain text from a Tiptap/ProseMirror document or HTML string.
 * Handles both JSON document objects and raw HTML strings.
 */
export function extractTextFromTiptap(content: unknown): string {
	if (typeof content === "string") {
		return content.replaceAll(/<[^>]*>/g, " ").trim();
	}
	if (typeof content === "object" && content !== null) {
		const text: string[] = [];
		const extract = (node: unknown) => {
			if (typeof node === "string") {
				text.push(node);
			} else if (typeof node === "object" && node !== null) {
				if ("text" in node && typeof node.text === "string") {
					text.push(node.text);
				}
				if ("content" in node && Array.isArray(node.content)) {
					for (const child of node.content) {
						extract(child);
					}
				}
			}
		};
		extract(content);
		return text.join(" ").trim();
	}
	return typeof content === "number" || typeof content === "boolean" ? String(content) : "";
}

export function hasTiptapContent(content: unknown): boolean {
	if (extractTextFromTiptap(content).length > 0) return true;
	if (typeof content === "string") {
		return /<img\b/i.test(content);
	}
	if (typeof content === "object" && content !== null) {
		const hasMedia = (node: unknown): boolean => {
			if (typeof node !== "object" || node === null) return false;
			if ("type" in node && node.type === "image") return true;
			if ("content" in node && Array.isArray(node.content)) {
				return node.content.some(hasMedia);
			}
			return false;
		};
		return hasMedia(content);
	}
	return false;
}
