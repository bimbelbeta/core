const SPACING = /(?<![\w.-])-?(?:[mp][xytblrse]?|gap(?:-[xy])?|space-[xy])-(\d+(?:\.\d+)?)(?![\w./])/g;
const DUPLICATE_BORDER = /(?<![\w-])(?:border(?:-[xytblrse])?|divide)-neutral-(200|300)(?![\w/])/g;
const OFF_SCALE_RADIUS = /(?<![\w-])rounded(?:-[trblse]{1,2})?(?:-\[[^\]]+\]|(?=\s|$))/g;

/** Every multiple of 4px except the odd steps above 20px, plus the half-steps that tight clusters need below 12px. */
function isOnSpacingScale(step) {
	if (step <= 2.5) return Number.isInteger(step * 2);
	return Number.isInteger(step) && (step <= 6 || step % 2 === 0);
}

function findProblems(text) {
	const problems = [];
	for (const [className, step] of text.matchAll(SPACING)) {
		if (!isOnSpacingScale(Number(step))) {
			problems.push(
				`"${className}" is off the spacing scale. Use 0.5–2.5 in half-steps, 3–6, or an even step above 6.`,
			);
		}
	}
	for (const [className, shade] of text.matchAll(DUPLICATE_BORDER)) {
		const token = shade === "200" ? "the default border color" : "border-input";
		problems.push(`"${className}" duplicates a token. Use ${token}.`);
	}
	for (const [className] of text.matchAll(OFF_SCALE_RADIUS)) {
		problems.push(
			`"${className}" is off the radius scale. Use sm (chip), md (control), lg (nested box), xl (page card), 2xl (modal) or full.`,
		);
	}
	return problems;
}

/** Only strings that hold class names count, so prose that happens to say "rounded" is left alone. */
function isClassNameString(node) {
	let current = node;
	while (current.parent) {
		current = current.parent;
		if (current.type === "JSXAttribute") return /classname$/i.test(current.name?.name ?? "");
		if (current.type === "CallExpression") {
			if (current.callee.type === "Identifier" && /^(?:cn|cva|buttonVariants)$/.test(current.callee.name)) return true;
		}
		if (current.type === "VariableDeclarator") return true;
		if (current.type === "JSXElement" || /Function/.test(current.type)) return false;
	}
	return false;
}

const onScale = {
	meta: {
		type: "suggestion",
		docs: { description: "Keep spacing, border colors and radii on the design system's scales (docs/adr/0005)" },
		schema: [],
	},
	create(context) {
		const check = (node, text) => {
			const problems = findProblems(text);
			if (problems.length === 0 || !isClassNameString(node)) return;
			for (const message of problems) context.report({ node, message });
		};
		return {
			Literal(node) {
				if (typeof node.value === "string") check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.raw);
			},
		};
	},
};

export default {
	meta: {
		name: "design-tokens",
	},
	rules: {
		"on-scale": onScale,
	},
};
