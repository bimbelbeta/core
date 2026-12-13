import { createCn } from "cn/config";

export const cn = createCn({
	extend: {
		classGroups: {
			"font-size": [{ text: ["page-title", "section-title", "row-title", "meta", "metric"] }],
		},
	},
});
