import { describe, expect, test } from "bun:test";
import { attemptsExportFileName, buildAttemptsTable, sanitizeCell, toCsv } from "./attempts-export";

const exportData = {
	tryout: { id: 7, title: "Tryout UTBK", category: "utbk" as const },
	subtests: [
		{ id: 2, name: "Penalaran Matematika", order: 2 },
		{ id: 1, name: "Literasi, Bahasa", order: 1 },
	],
	rows: [
		{
			attemptId: 11,
			attemptNumber: 1,
			rank: 1,
			userId: "u1",
			userName: "Budi",
			userEmail: "budi@example.com",
			targetUniversityName: null,
			targetStudyProgramName: null,
			status: "finished" as const,
			startedAt: new Date(2026, 5, 23, 9, 0),
			completedAt: null,
			totalScore: 640,
			subtestScores: [{ subtestId: 1, score: 700, correctCount: 15, questionCount: 20 }],
		},
	],
};

describe("buildAttemptsTable", () => {
	test("orders subtest columns by subtest order", () => {
		const [header] = buildAttemptsTable(exportData);
		expect(header?.slice(10)).toEqual([
			"Literasi, Bahasa",
			"Literasi, Bahasa (Benar)",
			"Penalaran Matematika",
			"Penalaran Matematika (Benar)",
		]);
	});

	test("fills missing subtest scores with empty cells", () => {
		const [, row] = buildAttemptsTable(exportData);
		expect(row?.slice(6)).toEqual(["Selesai", expect.any(String), null, 640, 700, "15/20", null, null]);
	});
});

describe("toCsv", () => {
	test("quotes cells containing commas and quotes", () => {
		expect(toCsv([["a,b", 'say "hi"', null, 3]])).toBe('﻿"a,b","say ""hi""",,3');
	});
});

describe("sanitizeCell", () => {
	test("neutralizes spreadsheet formulas", () => {
		expect(sanitizeCell("=SUM(A1)")).toBe("'=SUM(A1)");
		expect(sanitizeCell(-5)).toBe(-5);
	});
});

describe("attemptsExportFileName", () => {
	test("uses the Hasil_Tryout_{id}_{YYYYMMDD} format", () => {
		expect(attemptsExportFileName(7, new Date(2026, 11, 3), "xlsx")).toBe("Hasil_Tryout_7_20261203.xlsx");
	});
});
