import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import { tryout, tryoutAttempt, tryoutSubtest, tryoutSubtestQuestion } from "@bimbelbeta/db/schema/tryout";
import { call } from "@orpc/server";
import { and, asc, eq, inArray } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const userId = `tryout-retake-it-${crypto.randomUUID()}`;
const session = makeSession({ id: userId, role: "user", tryoutCredits: 0 });
const options = { context: { session } };

let tryoutId = 0;
let subtestId = 0;
let questionId = 0;
let wrongChoiceId = 0;
let correctChoiceId = 0;
const createdTryoutIds: number[] = [];
const createdQuestionIds: number[] = [];

describe.skipIf(!enabled)("tryout retake integration", () => {
	beforeAll(async () => {
		await db.insert(user).values({ id: userId, name: userId, email: session.user.email, role: "user" });

		const [createdTryout] = await db
			.insert(tryout)
			.values({
				title: `${userId} retake-tryout`,
				status: "published",
				category: "utbk",
				startsAt: new Date(Date.now() - 60_000),
			})
			.returning();
		tryoutId = createdTryout!.id;
		createdTryoutIds.push(tryoutId);

		const [createdSubtest] = await db
			.insert(tryoutSubtest)
			.values({ tryoutId, name: "Subtest Retake", duration: 30, order: 1 })
			.returning();
		subtestId = createdSubtest!.id;

		const [createdQuestion] = await db
			.insert(question)
			.values({
				type: "multiple_choice",
				content: `${userId} 2 + 2 = ?`,
				discussion: "Hasilnya 4.",
			})
			.returning();
		questionId = createdQuestion!.id;
		createdQuestionIds.push(questionId);

		const choices = await db
			.insert(questionChoice)
			.values([
				{ questionId, code: "A", content: "3", isCorrect: false },
				{ questionId, code: "B", content: "4", isCorrect: true },
			])
			.returning();
		wrongChoiceId = choices.find((choice) => !choice.isCorrect)!.id;
		correctChoiceId = choices.find((choice) => choice.isCorrect)!.id;

		await db.insert(tryoutSubtestQuestion).values({ subtestId, questionId, order: 1 });
	});

	afterAll(async () => {
		if (createdTryoutIds.length > 0) {
			await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
		}
		if (createdQuestionIds.length > 0) {
			await db.delete(question).where(inArray(question.id, createdQuestionIds));
		}
		await db.delete(user).where(eq(user.id, userId));
	});

	test("isolates retake attempts across list, result, review, and concurrent double-retake", async () => {
		await expect(call(appRouter.tryout.start, { id: tryoutId, retake: true }, options)).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Belum ada pengerjaan tryout yang selesai untuk diulang",
		});

		const attempt1 = await call(appRouter.tryout.start, { id: tryoutId }, options);
		expect(attempt1.attemptNumber).toBe(1);
		expect(attempt1.status).toBe("ongoing");

		await call(
			appRouter.tryout.saveAnswer,
			{ tryoutId, questionId, answerType: "choice", selectedChoiceId: wrongChoiceId },
			options,
		);
		const submit1 = await call(appRouter.tryout.submitTryout, { tryoutId }, options);
		expect(submit1.score).toBe(0);

		const resumedWithoutRetake = await call(appRouter.tryout.start, { id: tryoutId }, options);
		expect(resumedWithoutRetake.id).toBe(attempt1.id);
		expect(resumedWithoutRetake.attemptNumber).toBe(1);

		const attempt2 = await call(appRouter.tryout.start, { id: tryoutId, retake: true }, options);
		expect(attempt2.id).not.toBe(attempt1.id);
		expect(attempt2.attemptNumber).toBe(2);
		expect(attempt2.status).toBe("ongoing");

		const resumedOngoingRetake = await call(appRouter.tryout.start, { id: tryoutId, retake: true }, options);
		expect(resumedOngoingRetake.id).toBe(attempt2.id);

		const foundDuringRetake = await call(appRouter.tryout.find, { id: tryoutId }, options);
		expect(foundDuringRetake.attempt.id).toBe(attempt2.id);
		expect(foundDuringRetake.attempt.attemptNumber).toBe(2);

		await call(
			appRouter.tryout.saveAnswer,
			{ tryoutId, questionId, answerType: "choice", selectedChoiceId: correctChoiceId },
			options,
		);
		const submit2 = await call(appRouter.tryout.submitTryout, { tryoutId }, options);
		expect(submit2.score).toBe(1000);

		const listResult = await call(appRouter.tryout.list, { limit: 50, level: "utbk" }, options);
		const matchingRows = listResult.items.filter((item) => item.id === tryoutId);
		expect(matchingRows).toHaveLength(1);
		expect(matchingRows[0]).toMatchObject({
			id: tryoutId,
			attemptId: attempt2.id,
			attemptNumber: 2,
			attemptStatus: "finished",
		});

		const result1 = await call(appRouter.tryout.result, { attemptId: attempt1.id }, options);
		expect(result1.attemptNumber).toBe(1);
		expect(result1.isRetake).toBe(false);
		expect(result1.score).toBe(0);
		expect(
			result1.allAttempts.map((item) => ({ id: item.id, attemptNumber: item.attemptNumber, score: item.score })),
		).toEqual([
			{ id: attempt1.id, attemptNumber: 1, score: 0 },
			{ id: attempt2.id, attemptNumber: 2, score: 1000 },
		]);

		const result2 = await call(appRouter.tryout.result, { attemptId: attempt2.id }, options);
		expect(result2.attemptNumber).toBe(2);
		expect(result2.isRetake).toBe(true);
		expect(result2.score).toBe(1000);
		expect(result2.allAttempts.map((item) => item.attemptNumber)).toEqual([1, 2]);

		const review1 = await call(appRouter.tryout.review, { attemptId: attempt1.id, subtestId }, options);
		expect(review1.attemptNumber).toBe(1);
		expect(review1.isRetake).toBe(false);
		expect(review1.questions[0]?.userAnswer.selectedChoiceId).toBe(wrongChoiceId);

		const review2 = await call(appRouter.tryout.review, { attemptId: attempt2.id, subtestId }, options);
		expect(review2.attemptNumber).toBe(2);
		expect(review2.isRetake).toBe(true);
		expect(review2.questions[0]?.userAnswer.selectedChoiceId).toBe(correctChoiceId);

		const [concurrentA, concurrentB] = await Promise.all([
			call(appRouter.tryout.start, { id: tryoutId, retake: true }, options),
			call(appRouter.tryout.start, { id: tryoutId, retake: true }, options),
		]);
		expect(concurrentA.id).toBe(concurrentB.id);
		expect(concurrentA.attemptNumber).toBe(3);

		const allDbAttempts = await db
			.select()
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.tryoutId, tryoutId), eq(tryoutAttempt.userId, userId)))
			.orderBy(asc(tryoutAttempt.attemptNumber));
		expect(allDbAttempts.map((row) => row.attemptNumber)).toEqual([1, 2, 3]);
	});
});
