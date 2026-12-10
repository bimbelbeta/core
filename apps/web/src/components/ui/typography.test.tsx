import { afterEach, describe, expect, test } from "bun:test";
import "@/test/dom";
import type * as React from "react";

const { cleanup, render } = await import("@testing-library/react");
const { createElement } = await import("react");
type ComponentProps<T extends React.ElementType> = import("react").ComponentProps<T>;
const { Typography } = await import("./typography");

afterEach(cleanup);

const renderVariant = (props: ComponentProps<typeof Typography>) => {
	const { container } = render(createElement(Typography, props, "teks"));
	return container.firstElementChild;
};

describe("Typography", () => {
	test("renders the element its variant names", () => {
		expect(renderVariant({ variant: "title" })?.tagName).toBe("H1");
		expect(renderVariant({ variant: "subtitle1" })?.tagName).toBe("H2");
		expect(renderVariant({ variant: "subtitle2" })?.tagName).toBe("H3");
		expect(renderVariant({ variant: "body" })?.tagName).toBe("P");
	});

	test("lets as override the element while keeping the variant's classes", () => {
		const node = renderVariant({ variant: "title", as: "h3" });
		expect(node?.tagName).toBe("H3");
		expect(node?.className).toContain("text-page-title");
	});

	test("applies the variant's default tone", () => {
		expect(renderVariant({ variant: "caption" })?.className).toContain("text-muted-foreground");
		expect(renderVariant({ variant: "body" })?.className).not.toContain("text-muted-foreground");
	});

	test("an explicit tone wins over the default", () => {
		expect(renderVariant({ variant: "caption", tone: "destructive" })?.className).toContain("text-red-200");
	});
});
