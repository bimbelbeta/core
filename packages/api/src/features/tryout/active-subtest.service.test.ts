import { describe, expect, setSystemTime, test } from "bun:test";
import { DomainError } from "@/lib/domain-error";
import { createActiveSubtestService } from "./active-subtest.service";
import type { ActiveSessionAttempt, AnswerFields } from "./repository";

type RecordedAnswer = { attemptId: number; questionId: number; fields: AnswerFields };

function makeRepository(rows: {
	attempt?: ActiveSessionAttempt | undefined;
	answers: RecordedAnswer[];
	toggles: Array<{ attemptId: number; questionId: number }>;
	validQuestionIds?: number[];
}) {
	return {
		getOngoingAttemptByTryoutIdAndUserId: async () => rows.attempt,
		isQuestionInSubtest: async (_subtestId: number, questionId: number) =>
			rows.validQuestionIds ? rows.validQuestionIds.includes(questionId) : true,
		upsertAnswer: async (attemptId: number, questionId: number, fields: AnswerFields) => {
			rows.answers.push({ attemptId, questionId, fields });
		},
		toggleAnswerDoubtful: async (attemptId: number, questionId: number) => {
			rows.toggles.push({ attemptId, questionId });
		},
	};
}

function sessionWith(
	subtestAttempts: Array<{ subtestId?: number; status: "ongoing" | "finished"; deadline: Date }>,
	breakEndsAt: Date | null = null,
) {
	return {
		id: 42,
		breakEndsAt,
		subtestAttempts: subtestAttempts.map((item, index) => ({ subtestId: item.subtestId ?? index + 1, ...item })),
	};
}

describe("active subtest service", () => {
	test("returns the user's active attempt", async () => {
		const tryoutRepository = makeRepository({
			attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
			answers: [],
			toggles: [],
		});
		const service = createActiveSubtestService({ tryoutRepository });
		expect(await service.require(1, "user-1")).toEqual({ attemptId: 42, subtestId: 1 });
	});

	test("rejects missing attempts and missing active subtests", async () => {
		const missing = createActiveSubtestService({ tryoutRepository: makeRepository({ answers: [], toggles: [] }) });
		const finished = createActiveSubtestService({
			tryoutRepository: makeRepository({
				attempt: sessionWith([{ status: "finished", deadline: new Date(0) }]),
				answers: [],
				toggles: [],
			}),
		});
		await expect(missing.require(1, "user-1")).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Tidak ada pengerjaan yang aktif",
		});
		await expect(finished.require(1, "user-1")).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Tidak ada subtest yang aktif",
		});
	});

	test("rejects an expired subtest and permits a future deadline", async () => {
		const expired = createActiveSubtestService({
			tryoutRepository: makeRepository({
				attempt: sessionWith([{ status: "ongoing", deadline: new Date(0) }]),
				answers: [],
				toggles: [],
			}),
		});
		const future = createActiveSubtestService({
			tryoutRepository: makeRepository({
				attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
				answers: [],
				toggles: [],
			}),
		});
		await expect(expired.require(1, "user-1")).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Batas waktu subtest telah habis",
		});
		expect(await future.require(1, "user-1")).toEqual({ attemptId: 42, subtestId: 1 });
	});

	test("reports expected failures as DomainError", async () => {
		const service = createActiveSubtestService({ tryoutRepository: makeRepository({ answers: [], toggles: [] }) });
		await expect(service.require(1, "user-1")).rejects.toBeInstanceOf(DomainError);
	});

	test("saves the answer field matching the answer type against the active attempt", async () => {
		const answers: RecordedAnswer[] = [];
		const tryoutRepository = makeRepository({
			attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
			answers,
			toggles: [],
		});
		const service = createActiveSubtestService({ tryoutRepository });

		await expect(
			service.saveAnswer({ tryoutId: 1, questionId: 5, answerType: "choice", selectedChoiceId: 3 }, "user-1"),
		).resolves.toEqual({ success: true });
		await expect(
			service.saveAnswer({ tryoutId: 1, questionId: 6, answerType: "complex", selectedChoiceIds: [1, 2] }, "user-1"),
		).resolves.toEqual({ success: true });
		await expect(
			service.saveAnswer({ tryoutId: 1, questionId: 7, answerType: "essay", essayAnswer: "Jawaban" }, "user-1"),
		).resolves.toEqual({ success: true });

		expect(answers).toEqual([
			{
				attemptId: 42,
				questionId: 5,
				fields: { selectedChoiceId: 3, selectedChoiceIds: null, essayAnswer: null },
			},
			{
				attemptId: 42,
				questionId: 6,
				fields: { selectedChoiceId: null, selectedChoiceIds: [1, 2], essayAnswer: null },
			},
			{
				attemptId: 42,
				questionId: 7,
				fields: { selectedChoiceId: null, selectedChoiceIds: null, essayAnswer: "Jawaban" },
			},
		]);
	});

	test("does not write an answer when the session is rejected", async () => {
		const answers: RecordedAnswer[] = [];
		const service = createActiveSubtestService({ tryoutRepository: makeRepository({ answers, toggles: [] }) });
		await expect(
			service.saveAnswer({ tryoutId: 1, questionId: 5, answerType: "choice", selectedChoiceId: 3 }, "user-1"),
		).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Tidak ada pengerjaan yang aktif" });
		expect(answers).toEqual([]);
	});

	test("toggles the ragu-ragu flag on the active attempt", async () => {
		const toggles: Array<{ attemptId: number; questionId: number }> = [];
		const tryoutRepository = makeRepository({
			attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
			answers: [],
			toggles,
		});
		const service = createActiveSubtestService({ tryoutRepository });

		await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).resolves.toEqual({ success: true });
		expect(toggles).toEqual([{ attemptId: 42, questionId: 5 }]);
	});

	test("does not toggle when the session is rejected", async () => {
		const toggles: Array<{ attemptId: number; questionId: number }> = [];
		const service = createActiveSubtestService({ tryoutRepository: makeRepository({ answers: [], toggles }) });
		await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Tidak ada pengerjaan yang aktif",
		});
		expect(toggles).toEqual([]);
	});

	test("rejects saveAnswer and toggleRaguRagu when question does not belong to the active subtest", async () => {
		const answers: RecordedAnswer[] = [];
		const toggles: Array<{ attemptId: number; questionId: number }> = [];
		const service = createActiveSubtestService({
			tryoutRepository: makeRepository({
				attempt: sessionWith([{ subtestId: 10, status: "ongoing", deadline: new Date("2100-01-01") }]),
				answers,
				toggles,
				validQuestionIds: [101, 102],
			}),
		});

		await expect(
			service.saveAnswer({ tryoutId: 1, questionId: 999, answerType: "choice", selectedChoiceId: 3 }, "user-1"),
		).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Soal tidak termasuk dalam subtes yang sedang aktif",
		});
		await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 999 }, "user-1")).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Soal tidak termasuk dalam subtes yang sedang aktif",
		});
		expect(answers).toEqual([]);
		expect(toggles).toEqual([]);
	});

	test("rejects saveAnswer and toggleRaguRagu at exact 0-second deadline boundary with zero mutations", async () => {
		const exactDeadline = new Date("2026-06-01T12:00:00.000Z");
		const answers: RecordedAnswer[] = [];
		const toggles: Array<{ attemptId: number; questionId: number }> = [];
		const service = createActiveSubtestService({
			tryoutRepository: makeRepository({
				attempt: sessionWith([{ status: "ongoing", deadline: exactDeadline }]),
				answers,
				toggles,
			}),
		});

		setSystemTime(exactDeadline);
		try {
			await expect(service.require(1, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Batas waktu subtest telah habis",
			});
			await expect(
				service.saveAnswer({ tryoutId: 1, questionId: 5, answerType: "choice", selectedChoiceId: 3 }, "user-1"),
			).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Batas waktu subtest telah habis" });
			await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Batas waktu subtest telah habis",
			});
			expect(answers).toEqual([]);
			expect(toggles).toEqual([]);
		} finally {
			setSystemTime();
		}
	});

	test("rejects saveAnswer and toggleRaguRagu during active break and unstarted post-break with Subtes belum dimulai", async () => {
		const now = new Date("2026-06-01T12:00:00.000Z");
		setSystemTime(now);
		try {
			const duringBreakAnswers: RecordedAnswer[] = [];
			const duringBreakToggles: Array<{ attemptId: number; questionId: number }> = [];
			const duringBreak = createActiveSubtestService({
				tryoutRepository: makeRepository({
					attempt: sessionWith(
						[{ status: "finished", deadline: new Date(now.getTime() - 10_000) }],
						new Date(now.getTime() + 50_000),
					),
					answers: duringBreakAnswers,
					toggles: duringBreakToggles,
				}),
			});
			await expect(
				duringBreak.saveAnswer({ tryoutId: 1, questionId: 5, answerType: "choice", selectedChoiceId: 3 }, "user-1"),
			).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Subtes belum dimulai" });
			await expect(duringBreak.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtes belum dimulai",
			});
			expect(duringBreakAnswers).toEqual([]);
			expect(duringBreakToggles).toEqual([]);

			const expiredBreak = createActiveSubtestService({
				tryoutRepository: makeRepository({
					attempt: sessionWith(
						[{ status: "finished", deadline: new Date(now.getTime() - 70_000) }],
						new Date(now.getTime() - 10_000),
					),
					answers: [],
					toggles: [],
				}),
			});
			await expect(expiredBreak.require(1, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtes belum dimulai",
			});
		} finally {
			setSystemTime();
		}
	});
});
