import { describe, expect, test } from "bun:test";
import { listSearchParams } from "./use-list-search";

describe("listSearchParams", () => {
	test("omits empty filters and keeps limit", () => {
		expect(listSearchParams({ search: "", role: undefined }, 10)).toEqual({ limit: 10 });
	});

	test("keeps false, which a truthiness check would drop", () => {
		expect(listSearchParams({ isPremium: false }, 10)).toEqual({ isPremium: false, limit: 10 });
	});

	test("carries every provided filter", () => {
		expect(listSearchParams({ search: "ana", role: "admin", isPremium: true }, 5)).toEqual({
			search: "ana",
			role: "admin",
			isPremium: true,
			limit: 5,
		});
	});
});
