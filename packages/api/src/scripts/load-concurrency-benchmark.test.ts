import { describe, expect, test } from "bun:test";
import { computePercentile, type LatencySummary, summarizeLatencies } from "./load-concurrency-benchmark";

describe("load concurrency benchmark stats helpers", () => {
	test("computePercentile handles empty, single, unsorted, and boundary percentiles", () => {
		expect(computePercentile([], 50)).toBe(0);
		expect(computePercentile([42.126], 50)).toBe(42.13);
		expect(computePercentile([42.126], 99)).toBe(42.13);

		const unsorted = [100, 10, 50, 20, 90, 30, 80, 40, 70, 60];
		expect(computePercentile(unsorted, 0)).toBe(10);
		expect(computePercentile(unsorted, 50)).toBe(50);
		expect(computePercentile(unsorted, 95)).toBe(100);
		expect(computePercentile(unsorted, 99)).toBe(100);
		expect(computePercentile(unsorted, -10)).toBe(10);
		expect(computePercentile(unsorted, 150)).toBe(100);
		expect(unsorted).toEqual([100, 10, 50, 20, 90, 30, 80, 40, 70, 60]);
	});

	test("summarizeLatencies returns zeroes for empty input", () => {
		const summary: LatencySummary = summarizeLatencies([]);
		expect(summary).toEqual({
			count: 0,
			minMs: 0,
			maxMs: 0,
			meanMs: 0,
			p50Ms: 0,
			p95Ms: 0,
			p99Ms: 0,
		});
	});

	test("summarizeLatencies computes min, max, mean, p50, p95, p99 rounded to 2 decimals", () => {
		const samples = Array.from({ length: 100 }, (_, index) => index + 1);
		const summary = summarizeLatencies(samples);
		expect(summary).toEqual({
			count: 100,
			minMs: 1,
			maxMs: 100,
			meanMs: 50.5,
			p50Ms: 50,
			p95Ms: 95,
			p99Ms: 99,
		});
	});
});
