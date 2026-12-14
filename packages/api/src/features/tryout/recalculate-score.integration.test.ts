import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import {
	tryout,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { call } from "@orpc/server";
import { eq, inArray } from "drizzle-orm";
import type { Session } from "@/context";
import { appRouter } from "@/routers";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const id = `recalc-score-it-${crypto.randomUUID()}`;
const now = new Date();

function makeSession(userId: string, role: "admin" | "user"): Session {
	return {
		user: {
			id: userId,
			name: userId,
			email: `${userId}@example.com`,
			emailVerified: false,
			image: null,
			createdAt: now,
			updatedAt: now,
			role,
			premiumExpiresAt: null,
			tryoutCredits: 0,
			targetUniversityId: null,
			targetStudyProgramId: null,
		},
		session: {
			id: userId,
			userId,
			token: userId,
			expiresAt: new Date("2100-01-01"),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
		},
	};
}

const adminUserId = `${id}-admin`;
const studentUserId = `${id}-student`;
const otherUserId = `${id}-other`;
const adminOptions = { context: { session: makeSession(adminUserId, "admin") } };
const studentOptions = { context: { session: makeSession(studentUserId, "user") } };
const createdTryoutIds: number[] = [];
const createdQuestionIds: number[] = [];

async function readAttemptScore(attemptId: number) {
	const [row] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, attemptId));
	return row ? { status: row.status, score: row.score === null ? null : Number(row.score) } : null;
}

async function readSubtestScores(attemptId: number) {
	const rows = await db.select().from(tryoutSubtestAttempt).where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptId));
	return new Map(rows.map((row) => [row.subtestId, row.score === null ? null : Number(row.score)]));
}

describe.skipIf(!enabled)("TKA/UTBK scoring and automatic recalculation integration", () => {
	beforeAll(async () => {
		await db.insert(user).values([
			{ id: adminUserId, name: adminUserId, email: `${adminUserId}@example.com`, role: "admin" },
			{ id: studentUserId, name: studentUserId, email: `${studentUserId}@example.com`, role: "user" },
			{ id: otherUserId, name: otherUserId, email: `${otherUserId}@example.com`, role: "user" },
		]);
	});

	afterAll(async () => {
		if (createdTryoutIds.length > 0) await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
		if (createdQuestionIds.length > 0) await db.delete(question).where(inArray(question.id, createdQuestionIds));
		await db.delete(user).where(inArray(user.id, [adminUserId, studentUserId, otherUserId]));
	});

	test("scores TKA on 0-100 2-decimal scale ignoring scoringMap, counts unattempted subtests as 0, and populates result and history", async () => {
		const [tkaTryout] = await db
			.insert(tryout)
			.values({ title: `${id}-tka`, category: "sma", status: "published" })
			.returning();
		createdTryoutIds.push(tkaTryout!.id);

		const [s1, s2, sEmpty] = await db
			.insert(tryoutSubtest)
			.values([
				{ tryoutId: tkaTryout!.id, name: "Matematika", duration: 30, order: 1, scoringMap: { "2": 999, "3": 1000 } },
				{ tryoutId: tkaTryout!.id, name: "Bahasa", duration: 30, order: 2, scoringMap: { "1": 800 } },
				{ tryoutId: tkaTryout!.id, name: "Kosong", duration: 15, order: 3 },
			])
			.returning();

		const [q1, q2, q3, q4] = await db
			.insert(question)
			.values([
				{ type: "multiple_choice", content: `${id}-q1`, discussion: "D" },
				{ type: "multiple_choice", content: `${id}-q2`, discussion: "D" },
				{ type: "essay", content: `${id}-q3`, discussion: "D", essayCorrectAnswer: "jakarta" },
				{ type: "essay", content: `${id}-q4`, discussion: "D", essayCorrectAnswer: "bandung" },
			])
			.returning();
		createdQuestionIds.push(q1!.id, q2!.id, q3!.id, q4!.id);

		const [q1Correct, , q2Correct] = await db
			.insert(questionChoice)
			.values([
				{ questionId: q1!.id, code: "A", content: "Benar", isCorrect: true },
				{ questionId: q1!.id, code: "B", content: "Salah", isCorrect: false },
				{ questionId: q2!.id, code: "A", content: "Benar", isCorrect: true },
				{ questionId: q2!.id, code: "B", content: "Salah", isCorrect: false },
			])
			.returning();

		await db.insert(tryoutSubtestQuestion).values([
			{ subtestId: s1!.id, questionId: q1!.id, order: 1 },
			{ subtestId: s1!.id, questionId: q2!.id, order: 2 },
			{ subtestId: s1!.id, questionId: q3!.id, order: 3 },
			{ subtestId: s2!.id, questionId: q4!.id, order: 1 },
		]);

		const started = await call(appRouter.tryout.start, { id: tkaTryout!.id }, studentOptions);
		await call(
			appRouter.tryout.saveAnswer,
			{ tryoutId: tkaTryout!.id, questionId: q1!.id, answerType: "choice", selectedChoiceId: q1Correct!.id },
			studentOptions,
		);
		await call(
			appRouter.tryout.saveAnswer,
			{ tryoutId: tkaTryout!.id, questionId: q2!.id, answerType: "choice", selectedChoiceId: q2Correct!.id },
			studentOptions,
		);

		const submitted = await call(appRouter.tryout.submitTryout, { tryoutId: tkaTryout!.id }, studentOptions);
		expect(submitted).toEqual({ success: true, score: 33.34 });

		const subtestAttemptRows = await db
			.select()
			.from(tryoutSubtestAttempt)
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
		expect(subtestAttemptRows).toHaveLength(3);
		expect(subtestAttemptRows.every((row) => row.autoSubmitted === false && row.status === "finished")).toBe(true);
		const scoreBySubtest = new Map(subtestAttemptRows.map((row) => [row.subtestId, Number(row.score)]));
		expect(scoreBySubtest.get(s1!.id)).toBe(66.67);
		expect(scoreBySubtest.get(s2!.id)).toBe(0);

		const [retakeAttempt] = await db
			.insert(tryoutAttempt)
			.values({
				userId: studentUserId,
				tryoutId: tkaTryout!.id,
				attemptNumber: 2,
				deadline: new Date(Date.now() + 60_000),
				completedAt: new Date(),
				status: "finished",
				score: 80,
			})
			.returning();
		await db.insert(tryoutAttempt).values({
			userId: studentUserId,
			tryoutId: tkaTryout!.id,
			attemptNumber: 3,
			deadline: new Date(Date.now() + 60_000),
			completedAt: new Date(),
			status: "finished",
			isRevoked: true,
			score: 95,
		});

		const result = await call(appRouter.tryout.result, { attemptId: started.id }, studentOptions);
		expect(result.score).toBe(33.34);
		expect(result.maxScore).toBe(100);
		expect(result.subtestAttempts.find((sa) => sa.subtestId === s1!.id)).toMatchObject({
			score: 66.67,
			correctCount: 2,
			questionCount: 3,
		});
		expect(result.subtestAttempts.find((sa) => sa.subtestId === s2!.id)).toMatchObject({
			score: 0,
			correctCount: 0,
			questionCount: 1,
		});
		expect(result.subtestAttempts.find((sa) => sa.subtestId === sEmpty!.id)).toMatchObject({
			correctCount: 0,
			questionCount: 0,
		});
		expect(result.allAttempts).toEqual([
			{
				id: started.id,
				attemptNumber: 1,
				score: 33.34,
				status: "finished",
				completedAt: expect.any(Date),
			},
			{
				id: retakeAttempt!.id,
				attemptNumber: 2,
				score: 80,
				status: "finished",
				completedAt: expect.any(Date),
			},
		]);

		const history = await call(appRouter.tryout.history, undefined, studentOptions);
		const tkaHistoryItem = history.find((item) => item.id === started.id);
		expect(tkaHistoryItem).toMatchObject({ score: 33.34, maxScore: 100 });
	});

	test("recalculates finished attempts including retakes and revoked while leaving ongoing untouched across question and admin mutations", async () => {
		const [utbkTryout] = await db
			.insert(tryout)
			.values({ title: `${id}-utbk`, category: "utbk", status: "published" })
			.returning();
		createdTryoutIds.push(utbkTryout!.id);

		const [s1, s2] = await db
			.insert(tryoutSubtest)
			.values([
				{
					tryoutId: utbkTryout!.id,
					name: "Penalaran",
					duration: 30,
					order: 1,
					scoringMap: { "0": 100, "1": 600, "2": 900 },
				},
				{ tryoutId: utbkTryout!.id, name: "Literasi", duration: 30, order: 2, scoringMap: null },
			])
			.returning();

		const [qMc, qEssay, qComplex, qExtra] = await db
			.insert(question)
			.values([
				{ type: "multiple_choice", content: `${id}-mc`, discussion: "D" },
				{ type: "essay", content: `${id}-essay`, discussion: "D", essayCorrectAnswer: "alpha" },
				{ type: "multiple_choice_complex", content: `${id}-complex`, discussion: "D" },
				{ type: "multiple_choice", content: `${id}-extra`, discussion: "D" },
			])
			.returning();
		createdQuestionIds.push(qMc!.id, qEssay!.id, qComplex!.id, qExtra!.id);

		const [mcA, mcB] = await db
			.insert(questionChoice)
			.values([
				{ questionId: qMc!.id, code: "A", content: "A", isCorrect: true },
				{ questionId: qMc!.id, code: "B", content: "B", isCorrect: false },
			])
			.returning();

		const [cxA, cxB, cxC] = await db
			.insert(questionChoice)
			.values([
				{ questionId: qComplex!.id, code: "A", content: "C1", isCorrect: true },
				{ questionId: qComplex!.id, code: "B", content: "C2", isCorrect: true },
				{ questionId: qComplex!.id, code: "C", content: "C3", isCorrect: false },
			])
			.returning();

		const [extraA] = await db
			.insert(questionChoice)
			.values([
				{ questionId: qExtra!.id, code: "A", content: "E1", isCorrect: true },
				{ questionId: qExtra!.id, code: "B", content: "E2", isCorrect: false },
			])
			.returning();

		await db.insert(tryoutSubtestQuestion).values([
			{ subtestId: s1!.id, questionId: qMc!.id, order: 1 },
			{ subtestId: s1!.id, questionId: qEssay!.id, order: 2 },
			{ subtestId: s2!.id, questionId: qComplex!.id, order: 1 },
		]);

		const deadline = new Date(Date.now() + 60 * 60_000);
		const [attempt1, attempt2Retake, attempt3Revoked, attempt4Ongoing] = await db
			.insert(tryoutAttempt)
			.values([
				{
					userId: studentUserId,
					tryoutId: utbkTryout!.id,
					attemptNumber: 1,
					deadline,
					completedAt: now,
					status: "finished",
					score: 950,
				},
				{
					userId: studentUserId,
					tryoutId: utbkTryout!.id,
					attemptNumber: 2,
					deadline,
					completedAt: now,
					status: "finished",
					score: 950,
				},
				{
					userId: otherUserId,
					tryoutId: utbkTryout!.id,
					attemptNumber: 1,
					deadline,
					completedAt: now,
					status: "finished",
					isRevoked: true,
					score: 950,
				},
				{
					userId: otherUserId,
					tryoutId: utbkTryout!.id,
					attemptNumber: 2,
					deadline,
					status: "ongoing",
					score: null,
				},
			])
			.returning();

		for (const att of [attempt1!, attempt2Retake!, attempt3Revoked!]) {
			await db.insert(tryoutSubtestAttempt).values([
				{ tryoutAttemptId: att.id, subtestId: s1!.id, deadline, completedAt: now, status: "finished", score: 900 },
				{ tryoutAttemptId: att.id, subtestId: s2!.id, deadline, completedAt: now, status: "finished", score: 1000 },
			]);
			await db.insert(tryoutUserAnswer).values([
				{ attemptId: att.id, questionId: qMc!.id, selectedChoiceId: mcA!.id },
				{ attemptId: att.id, questionId: qEssay!.id, essayAnswer: "alpha" },
				{ attemptId: att.id, questionId: qComplex!.id, selectedChoiceIds: [cxA!.id, cxB!.id, cxC!.id] },
			]);
		}
		await db
			.insert(tryoutSubtestAttempt)
			.values([{ tryoutAttemptId: attempt4Ongoing!.id, subtestId: s1!.id, deadline, status: "ongoing", score: null }]);

		await call(
			appRouter.admin.tryout.questions.update,
			{
				id: qMc!.id,
				content: `${id}-mc-text-only`,
				discussion: "D2",
				choices: [
					{ id: mcA!.id, content: "A edited", isCorrect: true },
					{ id: mcB!.id, content: "B edited", isCorrect: false },
				],
			},
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 950 });

		await call(
			appRouter.admin.tryout.questions.update,
			{
				id: qMc!.id,
				content: `${id}-mc-flipped`,
				discussion: "D2",
				choices: [
					{ id: mcA!.id, content: "A", isCorrect: false },
					{ id: mcB!.id, content: "B", isCorrect: true },
				],
			},
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 300 });
		expect(await readAttemptScore(attempt2Retake!.id)).toEqual({ status: "finished", score: 300 });
		expect(await readAttemptScore(attempt3Revoked!.id)).toEqual({ status: "finished", score: 300 });
		expect(await readAttemptScore(attempt4Ongoing!.id)).toEqual({ status: "ongoing", score: null });

		await call(
			appRouter.admin.tryout.questions.update,
			{
				id: qEssay!.id,
				content: `${id}-essay`,
				discussion: "D",
				essayCorrectAnswer: "beta",
			},
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 50 });

		await call(appRouter.admin.tryout.questions.updateChoice, { id: cxC!.id, isCorrect: true }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 550 });
		const resultAfterChoiceUpdate = await call(appRouter.tryout.result, { attemptId: attempt1!.id }, studentOptions);
		expect(resultAfterChoiceUpdate.subtestAttempts.find((sa) => sa.subtestId === s2!.id)).toMatchObject({
			score: 1000,
			correctCount: 1,
			questionCount: 1,
		});
		const exportAfterChoiceUpdate = await call(
			appRouter.admin.tryout.attempts.export,
			{ id: utbkTryout!.id, includeRetakes: false },
			adminOptions,
		);
		const exportedStudent = exportAfterChoiceUpdate.rows.find((row) => row.attemptId === attempt1!.id);
		expect(exportedStudent?.subtestScores.find((subtestScore) => subtestScore.subtestId === s2!.id)).toMatchObject({
			score: 1000,
			correctCount: 1,
			questionCount: 1,
		});

		await call(appRouter.admin.tryout.questions.removeChoice, { id: cxC!.id }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 50 });
		const resultAfterChoiceDelete = await call(appRouter.tryout.result, { attemptId: attempt1!.id }, studentOptions);
		expect(resultAfterChoiceDelete.subtestAttempts.find((sa) => sa.subtestId === s2!.id)).toMatchObject({
			score: 0,
			correctCount: 0,
			questionCount: 1,
		});
		const exportAfterChoiceDelete = await call(
			appRouter.admin.tryout.attempts.export,
			{ id: utbkTryout!.id, includeRetakes: false },
			adminOptions,
		);
		const exportedStudentAfterDelete = exportAfterChoiceDelete.rows.find((row) => row.attemptId === attempt1!.id);
		expect(
			exportedStudentAfterDelete?.subtestScores.find((subtestScore) => subtestScore.subtestId === s2!.id),
		).toMatchObject({
			score: 0,
			correctCount: 0,
			questionCount: 1,
		});

		await call(
			appRouter.admin.tryout.subtest.update,
			{ id: s1!.id, scoringMap: { "0": 200, "1": 700, "2": 950 } },
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 100 });

		await call(appRouter.admin.tryout.update, { id: utbkTryout!.id, category: "sma" }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 0 });
		const tkaSubtestScores = await readSubtestScores(attempt1!.id);
		expect(tkaSubtestScores.get(s1!.id)).toBe(0);
		expect(tkaSubtestScores.get(s2!.id)).toBe(0);

		await call(appRouter.admin.tryout.update, { id: utbkTryout!.id, category: "utbk" }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 100 });

		await db
			.insert(tryoutUserAnswer)
			.values({ attemptId: attempt1!.id, questionId: qExtra!.id, selectedChoiceId: extraA!.id });
		await call(
			appRouter.admin.tryout.questionsBulk.addQuestionToSubtest,
			{ subtestId: s2!.id, questionId: qExtra!.id },
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 350 });

		await call(
			appRouter.admin.tryout.questionsBulk.removeQuestionFromSubtest,
			{ subtestId: s2!.id, questionId: qComplex!.id },
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 600 });

		await call(appRouter.admin.tryout.questions.remove, { id: qExtra!.id }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 200 });

		await call(appRouter.admin.tryout.subtest.remove, { id: s2!.id }, adminOptions);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 200 });

		await call(
			appRouter.admin.tryout.questions.update,
			{
				id: qMc!.id,
				type: "essay",
				content: `${id}-switched-to-essay`,
				discussion: "D",
				essayCorrectAnswer: "unused",
			},
			adminOptions,
		);
		expect(await readAttemptScore(attempt1!.id)).toEqual({ status: "finished", score: 200 });
		expect(await readAttemptScore(attempt4Ongoing!.id)).toEqual({ status: "ongoing", score: null });
	});
});
