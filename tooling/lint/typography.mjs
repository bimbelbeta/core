const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

const noRawHeadings = {
	meta: {
		type: "suggestion",
		docs: {
			description: "Disallow raw HTML heading elements (h1-h6) in favor of Typography",
		},
		schema: [],
	},
	create(context) {
		return {
			JSXOpeningElement(node) {
				if (node.name?.type !== "JSXIdentifier") return;
				const tag = node.name.name;
				if (!HEADING_TAGS.has(tag)) return;

				context.report({
					node,
					message: `Avoid raw <${tag}> elements. Use <Typography variant="..."> from @/components/ui/typography (variants: page, section, card, item; hero and display on the landing and login pages; pass as="${tag}" to override the rendered element).`,
				});
			},
		};
	},
};

export default {
	meta: {
		name: "typography",
	},
	rules: {
		"no-raw-headings": noRawHeadings,
	},
};
