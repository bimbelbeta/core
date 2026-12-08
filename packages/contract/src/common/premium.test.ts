import { describe, expect, test } from "bun:test";
import { hasActivePremium } from "./premium";

const now = new Date("2026-06-01T10:00:00.000Z");

describe("hasActivePremium", () => {
	test("is premium until the expiry", () => {
		expect(hasActivePremium(new Date("2026-06-01T10:00:01.000Z"), now)).toBe(true);
	});

	test("is not premium at or after the expiry", () => {
		expect(hasActivePremium(now, now)).toBe(false);
		expect(hasActivePremium(new Date("2026-05-01T10:00:00.000Z"), now)).toBe(false);
	});

	test("is not premium without an expiry", () => {
		expect(hasActivePremium(null, now)).toBe(false);
		expect(hasActivePremium(undefined, now)).toBe(false);
	});
});
