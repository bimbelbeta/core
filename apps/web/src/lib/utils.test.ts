import { describe, expect, test } from "bun:test";
import { cn } from "./utils";

describe("cn", () => {
	test("keeps a text color next to a custom font-size utility", () => {
		expect(cn("text-muted-foreground", "text-meta")).toBe("text-muted-foreground text-meta");
		expect(cn("text-row-title", "text-muted-foreground")).toBe("text-row-title text-muted-foreground");
	});

	test("lets a custom font-size utility replace a stock one", () => {
		expect(cn("text-sm", "text-meta")).toBe("text-meta");
	});
});
