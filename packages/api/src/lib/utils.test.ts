import { describe, expect, test } from "bun:test";
import { pickDefined } from "./utils";

describe("pickDefined", () => {
	test("removes undefined values", () => {
		const result = pickDefined({ a: 1, b: undefined, c: "hello" });
		expect(result).toEqual({ a: 1, c: "hello" });
	});

	test("keeps null values", () => {
		const result = pickDefined({ a: null, b: 1 });
		expect(result).toEqual({ a: null, b: 1 });
	});

	test("keeps falsy values except undefined", () => {
		const result = pickDefined({ a: 0, b: false, c: "", d: undefined });
		expect(result).toEqual({ a: 0, b: false, c: "" });
	});

	test("returns empty object when all values are undefined", () => {
		const result = pickDefined({ a: undefined, b: undefined });
		expect(result).toEqual({});
	});

	test("returns identical object when no undefined values", () => {
		const result = pickDefined({ x: 1, y: 2 });
		expect(result).toEqual({ x: 1, y: 2 });
	});
});
