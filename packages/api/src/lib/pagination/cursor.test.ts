import { describe, expect, test } from "bun:test";
import {
	buildDateStringIdCursorPage,
	buildIdCursorPage,
	buildRankingCursorPage,
	buildStringIdCursorPage,
	createDateCursor,
	createDateStringIdCursor,
	createIdCursor,
	createRankingCursor,
	createStringIdCursor,
	decodeCursor,
	decodePageInput,
	decodeRankingPage,
	encodeCursor,
	parseDateCursor,
	parseDateStringIdCursor,
	parseIdCursor,
	parseRankingCursor,
	parseStringIdCursor,
} from "./cursor";

describe("encodeCursor / decodeCursor", () => {
	test("round-trips a plain string", () => {
		const original = "hello world";
		expect(decodeCursor(encodeCursor(original))).toBe(original);
	});

	test("round-trips an ISO date string", () => {
		const iso = "2025-06-15T10:00:00.000Z";
		expect(decodeCursor(encodeCursor(iso))).toBe(iso);
	});

	test("round-trips an empty string", () => {
		expect(decodeCursor(encodeCursor(""))).toBe("");
	});

	test("encoded value differs from original", () => {
		const original = "abc";
		expect(encodeCursor(original)).not.toBe(original);
	});
});

describe("createIdCursor / parseIdCursor", () => {
	test("round-trips a positive integer", () => {
		expect(parseIdCursor(createIdCursor(42))).toBe(42);
	});

	test("round-trips id=1", () => {
		expect(parseIdCursor(createIdCursor(1))).toBe(1);
	});

	test("round-trips a large id", () => {
		expect(parseIdCursor(createIdCursor(9999999))).toBe(9999999);
	});
});

describe("createDateCursor / parseDateCursor", () => {
	test("round-trips a Date", () => {
		const date = new Date("2025-06-15T10:00:00.000Z");
		const cursor = createDateCursor(date);
		const parsed = parseDateCursor(cursor);
		expect(parsed.toISOString()).toBe(date.toISOString());
	});

	test("throws on invalid cursor", () => {
		const badCursor = encodeCursor("not-a-date");
		expect(() => parseDateCursor(badCursor)).toThrow("Invalid date cursor");
	});
});

describe("createDateStringIdCursor / parseDateStringIdCursor", () => {
	test("round-trips a timestamp and arbitrary string id", () => {
		const date = new Date("2025-06-15T10:00:00.000Z");
		expect(parseDateStringIdCursor(createDateStringIdCursor(date, "user:with:colons"))).toEqual({
			date,
			id: "user:with:colons",
		});
	});

	test("rejects malformed cursors", () => {
		for (const value of ["not-json", JSON.stringify(["not-a-date", "user"]), JSON.stringify([0, ""])]) {
			expect(() => parseDateStringIdCursor(encodeCursor(value))).toThrow("Kursor tidak valid");
		}
	});

	test("builds stable cursors from createdAt and id", () => {
		const date = new Date("2025-06-15T10:00:00.000Z");
		const rows = [
			{ id: "a", createdAt: date },
			{ id: "b", createdAt: date },
		];
		const result = buildDateStringIdCursorPage(rows, 2, false, false);

		expect(result.pageInfo.startCursor).toBe(createDateStringIdCursor(date, "a"));
		expect(result.pageInfo.endCursor).toBe(createDateStringIdCursor(date, "b"));
	});
});

describe("buildIdCursorPage", () => {
	const makeItems = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1 }));

	test("forward: returns limit items when extra sentinel present", () => {
		const rows = makeItems(6); // fetched limit+1 = 6
		const { items, pageInfo } = buildIdCursorPage(rows, 5, false, false);
		expect(items).toHaveLength(5);
		expect(pageInfo.hasNextPage).toBe(true);
		expect(pageInfo.hasPreviousPage).toBe(false);
	});

	test("forward: hasNextPage=false when fewer rows than limit", () => {
		const rows = makeItems(3);
		const { items, pageInfo } = buildIdCursorPage(rows, 5, false, false);
		expect(items).toHaveLength(3);
		expect(pageInfo.hasNextPage).toBe(false);
	});

	test("forward with cursor: hasPreviousPage=true", () => {
		const rows = makeItems(3);
		const { pageInfo } = buildIdCursorPage(rows, 5, false, true);
		expect(pageInfo.hasPreviousPage).toBe(true);
	});

	test("backward: items are reversed", () => {
		const rows = makeItems(3); // ids: 1, 2, 3
		const { items } = buildIdCursorPage(rows, 5, true, false);
		expect(items.map((i) => i.id)).toEqual([3, 2, 1]);
	});

	test("backward: hasPreviousPage=true when extra sentinel present", () => {
		const rows = makeItems(6); // fetched limit+1
		const { pageInfo } = buildIdCursorPage(rows, 5, true, true);
		expect(pageInfo.hasPreviousPage).toBe(true);
		expect(pageInfo.hasNextPage).toBe(true); // hasCursor=true
	});

	test("startCursor and endCursor are set correctly", () => {
		const rows = makeItems(3); // ids: 1, 2, 3
		const { pageInfo } = buildIdCursorPage(rows, 5, false, false);
		expect(pageInfo.startCursor).toBe(createIdCursor(1));
		expect(pageInfo.endCursor).toBe(createIdCursor(3));
	});

	test("empty page: cursors are null", () => {
		const { pageInfo } = buildIdCursorPage([], 5, false, false);
		expect(pageInfo.startCursor).toBeNull();
		expect(pageInfo.endCursor).toBeNull();
		expect(pageInfo.hasNextPage).toBe(false);
		expect(pageInfo.hasPreviousPage).toBe(false);
	});
});

describe("createStringIdCursor / parseStringIdCursor", () => {
	test("round-trips a string id", () => {
		expect(parseStringIdCursor(createStringIdCursor("abc123"))).toBe("abc123");
	});

	test("round-trips a UUID", () => {
		const uuid = "550e8400-e29b-41d4-a716-446655440000";
		expect(parseStringIdCursor(createStringIdCursor(uuid))).toBe(uuid);
	});
});

describe("buildStringIdCursorPage", () => {
	const makeItems = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `id-${i + 1}` }));

	test("forward: returns limit items when extra sentinel present", () => {
		const rows = makeItems(6);
		const { items, pageInfo } = buildStringIdCursorPage(rows, 5, false, false);
		expect(items).toHaveLength(5);
		expect(pageInfo.hasNextPage).toBe(true);
		expect(pageInfo.hasPreviousPage).toBe(false);
	});

	test("forward: hasNextPage=false when fewer rows than limit", () => {
		const rows = makeItems(3);
		const { pageInfo } = buildStringIdCursorPage(rows, 5, false, false);
		expect(pageInfo.hasNextPage).toBe(false);
	});

	test("backward: items are reversed", () => {
		const rows = makeItems(3);
		const { items } = buildStringIdCursorPage(rows, 5, true, false);
		expect(items.map((i) => i.id)).toEqual(["id-3", "id-2", "id-1"]);
	});

	test("startCursor and endCursor use string id encoding", () => {
		const rows = makeItems(3);
		const { pageInfo } = buildStringIdCursorPage(rows, 5, false, false);
		expect(pageInfo.startCursor).toBe(createStringIdCursor("id-1"));
		expect(pageInfo.endCursor).toBe(createStringIdCursor("id-3"));
	});

	test("empty page: cursors are null", () => {
		const { pageInfo } = buildStringIdCursorPage([], 5, false, false);
		expect(pageInfo.startCursor).toBeNull();
		expect(pageInfo.endCursor).toBeNull();
	});

	test("custom key: cursors use the given row key", () => {
		const rows = Array.from({ length: 3 }, (_, i) => ({ usageId: `usage-${i + 1}`, userId: `user-${i + 1}` }));
		const { items, pageInfo } = buildStringIdCursorPage(rows, 5, false, false, "usageId");
		expect(items.map((i) => i.usageId)).toEqual(["usage-1", "usage-2", "usage-3"]);
		expect(pageInfo.startCursor).toBe(createStringIdCursor("usage-1"));
		expect(pageInfo.endCursor).toBe(createStringIdCursor("usage-3"));
	});

	test("custom key: backward pages reverse and keep the extra sentinel flags", () => {
		const rows = Array.from({ length: 4 }, (_, i) => ({ usageId: `usage-${i + 1}` }));
		const { items, pageInfo } = buildStringIdCursorPage(rows, 3, true, true, "usageId");
		expect(items.map((i) => i.usageId)).toEqual(["usage-3", "usage-2", "usage-1"]);
		expect(pageInfo.hasPreviousPage).toBe(true);
		expect(pageInfo.hasNextPage).toBe(true);
	});
});

describe("decodePageInput", () => {
	test("decodes a forward page with defaults", () => {
		expect(decodePageInput({})).toEqual({ limit: 20, backward: false, cursor: undefined, hasCursor: false });
	});

	test("decodes an undefined input", () => {
		expect(decodePageInput(undefined)).toEqual({ limit: 20, backward: false, cursor: undefined, hasCursor: false });
	});

	test("applies the requested limit and clamps it to a hundred", () => {
		expect(decodePageInput({ limit: 50 }).limit).toBe(50);
		expect(decodePageInput({ limit: 500 }).limit).toBe(100);
	});

	test("prefers the after cursor over the before cursor", () => {
		expect(decodePageInput({ after: "YQ" })).toEqual({
			limit: 20,
			backward: false,
			cursor: "YQ",
			hasCursor: true,
		});
	});

	test("marks a backward page from the before cursor", () => {
		expect(decodePageInput({ before: "YQ" })).toEqual({
			limit: 20,
			backward: true,
			cursor: "YQ",
			hasCursor: true,
		});
	});
});

describe("createRankingCursor / parseRankingCursor", () => {
	test("round-trips integer and decimal scores with non-null completedAt", () => {
		const completedAt = new Date("2025-06-15T10:00:00.123Z");
		expect(parseRankingCursor(createRankingCursor("800", completedAt, 42))).toEqual({
			score: "800",
			completedAt,
			id: 42,
		});
		expect(parseRankingCursor(createRankingCursor("83.33", completedAt, 7))).toEqual({
			score: "83.33",
			completedAt,
			id: 7,
		});
		expect(parseRankingCursor(createRankingCursor("0.00", new Date(0), 1))).toEqual({
			score: "0.00",
			completedAt: new Date(0),
			id: 1,
		});
	});

	test("round-trips null completedAt", () => {
		expect(parseRankingCursor(createRankingCursor("650.50", null, 19))).toEqual({
			score: "650.50",
			completedAt: null,
			id: 19,
		});
	});

	test("rejects malformed ranking cursors", () => {
		const invalidValues = [
			"",
			"not-a-cursor",
			"800:1234",
			"abc:1750000000000:1",
			"80.:1750000000000:1",
			".5:1750000000000:1",
			"800:not-a-timestamp:1",
			"800:999999999999999999999:1",
			"800:1750000000000:abc",
			"800:1750000000000:",
			"800:1750000000000:99999999999999999999",
		];
		for (const value of invalidValues) {
			expect(() => parseRankingCursor(encodeCursor(value))).toThrow("Kursor tidak valid");
		}
	});
});

describe("decodeRankingPage / buildRankingCursorPage", () => {
	test("decodes forward and backward ranking page inputs", () => {
		const completedAt = new Date("2025-06-15T10:00:00.000Z");
		const cursor = createRankingCursor("83.33", completedAt, 5);

		expect(decodeRankingPage(undefined)).toEqual({
			limit: 20,
			backward: false,
			cursorRanking: undefined,
			hasCursor: false,
		});
		expect(decodeRankingPage({ limit: 10, after: cursor })).toEqual({
			limit: 10,
			backward: false,
			cursorRanking: { score: "83.33", completedAt, id: 5 },
			hasCursor: true,
		});
		expect(decodeRankingPage({ limit: 10, before: cursor })).toEqual({
			limit: 10,
			backward: true,
			cursorRanking: { score: "83.33", completedAt, id: 5 },
			hasCursor: true,
		});
	});

	test("builds forward and backward pages preserving precision and null completedAt", () => {
		const t1 = new Date("2025-06-15T10:00:00.000Z");
		const rows = [
			{ id: 1, score: "900.50", completedAt: t1 },
			{ id: 2, score: "83.33", completedAt: null },
			{ id: 3, score: "83.33", completedAt: t1 },
		];

		const forward = buildRankingCursorPage(rows, 2, false, false);
		expect(forward.items.map((row) => row.id)).toEqual([1, 2]);
		expect(forward.pageInfo).toEqual({
			hasNextPage: true,
			hasPreviousPage: false,
			startCursor: createRankingCursor("900.50", t1, 1),
			endCursor: createRankingCursor("83.33", null, 2),
		});

		const backward = buildRankingCursorPage(rows, 2, true, true);
		expect(backward.items.map((row) => row.id)).toEqual([2, 1]);
		expect(backward.pageInfo).toEqual({
			hasNextPage: true,
			hasPreviousPage: true,
			startCursor: createRankingCursor("83.33", null, 2),
			endCursor: createRankingCursor("900.50", t1, 1),
		});
	});
});
