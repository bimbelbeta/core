export function convertToTiptap(text: string) {
	try {
		const parsed = JSON.parse(text);
		if (parsed && parsed.type === "doc") return parsed;
	} catch {
		// Not JSON: wrap it as plain text below.
	}

	return {
		type: "doc",
		content: [
			{
				type: "paragraph",
				content: [{ type: "text", text }],
			},
		],
	};
}
