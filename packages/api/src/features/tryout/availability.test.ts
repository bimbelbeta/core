import { describe, expect, test } from "bun:test";
import { availabilityOf } from "./availability";

const now = new Date("2026-06-01T10:00:00.000Z");
const before = new Date("2026-05-01T10:00:00.000Z");
const after = new Date("2026-07-01T10:00:00.000Z");

describe("availabilityOf", () => {
	test("is open with neither start nor end", () => {
		expect(availabilityOf({ startsAt: null, endsAt: null }, now)).toBe("open");
	});

	test("an unspecified start places no restriction", () => {
		expect(availabilityOf({ startsAt: null, endsAt: after }, now)).toBe("open");
		expect(availabilityOf({ startsAt: null, endsAt: before }, now)).toBe("expired");
	});

	test("an unspecified end places no restriction", () => {
		expect(availabilityOf({ startsAt: before, endsAt: null }, now)).toBe("open");
		expect(availabilityOf({ startsAt: after, endsAt: null }, now)).toBe("upcoming");
	});

	test("follows the window when both are set", () => {
		expect(availabilityOf({ startsAt: after, endsAt: new Date("2026-08-01T10:00:00.000Z") }, now)).toBe("upcoming");
		expect(availabilityOf({ startsAt: before, endsAt: after }, now)).toBe("open");
		expect(availabilityOf({ startsAt: new Date("2026-04-01T10:00:00.000Z"), endsAt: before }, now)).toBe("expired");
	});

	test("the window bounds are inclusive", () => {
		expect(availabilityOf({ startsAt: now, endsAt: now }, now)).toBe("open");
	});
});
