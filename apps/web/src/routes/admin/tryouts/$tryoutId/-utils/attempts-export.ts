import { formatDateTime } from "@/lib/format-date";
import type { BodyOutputs } from "@/lib/orpc";

type AttemptsExport = BodyOutputs["admin"]["tryout"]["attempts"]["export"];
type ExportCell = string | number | null;

const STATUS_LABELS = {
	finished: "Selesai",
	ongoing: "Berlangsung",
	not_started: "Belum Mulai",
} satisfies Record<AttemptsExport["rows"][number]["status"], string>;

const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const CSV_SPECIAL = /[",\n\r]/;

export function buildAttemptsTable({ subtests, rows }: AttemptsExport): ExportCell[][] {
	const orderedSubtests = [...subtests].sort((left, right) => left.order - right.order);
	const header = [
		"Peringkat",
		"Nama",
		"Email",
		"Universitas Tujuan",
		"Program Studi Tujuan",
		"Percobaan",
		"Status",
		"Mulai",
		"Selesai",
		"Skor Total",
		...orderedSubtests.flatMap((subtest) => [subtest.name, `${subtest.name} (Benar)`]),
	];
	const body = rows.map((row) => {
		const scores = new Map(row.subtestScores.map((score) => [score.subtestId, score]));
		return [
			row.rank,
			row.userName,
			row.userEmail,
			row.targetUniversityName,
			row.targetStudyProgramName,
			row.attemptNumber,
			STATUS_LABELS[row.status],
			formatDateTime(new Date(row.startedAt)),
			row.completedAt ? formatDateTime(new Date(row.completedAt)) : null,
			row.totalScore,
			...orderedSubtests.flatMap((subtest) => {
				const score = scores.get(subtest.id);
				return [score?.score ?? null, score ? `${score.correctCount}/${score.questionCount}` : null];
			}),
		];
	});
	return [header, ...body];
}

function sanitizeCell(cell: ExportCell) {
	return typeof cell === "string" && FORMULA_PREFIX.test(cell) ? `'${cell}` : cell;
}

function toCsvCell(cell: ExportCell) {
	const value = sanitizeCell(cell);
	if (value === null) return "";
	const text = String(value);
	return CSV_SPECIAL.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(table: ExportCell[][]) {
	return `﻿${table.map((row) => row.map(toCsvCell).join(",")).join("\r\n")}`;
}

export async function toXlsxBlob(table: ExportCell[][]) {
	const { default: writeXlsxFile } = await import("write-excel-file/browser");
	return writeXlsxFile(table.map((row) => row.map(sanitizeCell))).toBlob();
}

export function attemptsExportFileName(tryoutTitle: string, date: Date, extension: "csv" | "xlsx") {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	const title = tryoutTitle.replaceAll(/[^\p{L}\p{N}]+/gu, "_").replaceAll(/^_|_$/g, "");
	return `Hasil_${title}_${date.getFullYear()}${month}${day}.${extension}`;
}
