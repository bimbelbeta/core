import { describe, expect, test } from "bun:test";
import {
	canAccessContent,
	isFirstContent,
	isFirstSubject,
	isSubjectPremium,
} from "@bimbelbeta/contract/common/feature-flags";

describe("canAccessContent", () => {
	test("allows all content when premiumContentGate is disabled", () => {
		expect(canAccessContent(false, "user", 1, 1)).toBe(true);
		expect(canAccessContent(false, "user", 5, 8)).toBe(true);
		expect(canAccessContent(false, undefined, 3, 4)).toBe(true);
		expect(canAccessContent(true, "user", 5, 8)).toBe(true);
		expect(canAccessContent(false, "admin", 5, 8)).toBe(true);
	});

	test("gates non-free content for non-premium users when premiumContentGate is enabled", () => {
		const gated = { premiumContentGate: true };
		expect(canAccessContent(false, "user", 1, 1, gated)).toBe(true);
		expect(canAccessContent(false, "user", 1, 2, gated)).toBe(false);
		expect(canAccessContent(false, "user", 2, 1, gated)).toBe(false);
		expect(canAccessContent(true, "user", 5, 8, gated)).toBe(true);
		expect(canAccessContent(false, "admin", 5, 8, gated)).toBe(true);
	});
});

describe("isSubjectPremium", () => {
	test("does not mark any subject as premium-only when premiumContentGate is disabled", () => {
		expect(isSubjectPremium(1, "user", false)).toBe(false);
		expect(isSubjectPremium(5, "user", false)).toBe(false);
		expect(isSubjectPremium(5, undefined, false)).toBe(false);
		expect(isSubjectPremium(5, "user", true)).toBe(false);
		expect(isSubjectPremium(5, "admin", false)).toBe(false);
	});

	test("marks subjects after the first as premium when premiumContentGate is enabled", () => {
		const gated = { premiumContentGate: true };
		expect(isSubjectPremium(1, "user", false, gated)).toBe(false);
		expect(isSubjectPremium(2, "user", false, gated)).toBe(true);
		expect(isSubjectPremium(2, "user", true, gated)).toBe(false);
		expect(isSubjectPremium(2, "admin", false, gated)).toBe(false);
	});
});

describe("isFirstSubject", () => {
	test("returns true for order 1 and false for order > 1", () => {
		expect(isFirstSubject(1)).toBe(true);
		expect(isFirstSubject(2)).toBe(false);
		expect(isFirstSubject(10)).toBe(false);
	});
});

describe("isFirstContent", () => {
	test("returns true for order 1 and false for order > 1", () => {
		expect(isFirstContent(1)).toBe(true);
		expect(isFirstContent(2)).toBe(false);
		expect(isFirstContent(10)).toBe(false);
	});
});
