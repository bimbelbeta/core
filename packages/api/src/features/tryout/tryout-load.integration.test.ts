import { afterAll, describe, expect, test } from "bun:test";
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
import { and, eq, inArray } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const runId = `tryout-load-it-${crypto.randomUUID()}`;
const createdTryoutIds: number[] = [];
const createdQuestionIds: number[] = [];
const createdUserIds: string[] = [];

interface QuestionFixture {
	questionId: number;
	correctChoiceId: number;
	wrongChoiceId: number;
}

async function createUsers(prefix: string, count: number) {
	const users = Array.from({ length: count }, (_, idx) => {
		const id = `${runId}-${prefix}-${idx}`;
		const session = makeSession({ id, tryoutCredits: 0 });
		return { id, session, options: { context: { session } } };
	});
	await db.insert(user).values(
		users.map((entry) => ({
			id: entry.id,
			name: entry.id,
			email: entry.session.user.email,
			role: "user" as const,
			tryoutCredits: 0,
		})),
	);
	for (const entry of users) {
		createdUserIds.push(entry.id);
	}
	return users;
}

async function createQuestions(prefix: string, count: number): Promise<QuestionFixture[]> {
	const insertedQuestions = await db
		.insert(question)
		.values(
			Array.from({ length: count }, (_, idx) => ({
				type: "multiple_choice" as const,
				content: `${runId}-${prefix}-q-${idx}`,
				discussion: "Pembahasan",
			})),
		)
		.returning();

	for (const q of insertedQuestions) {
		createdQuestionIds.push(q.id);
	}

	const insertedChoices = await db
		.insert(questionChoice)
		.values(
			insertedQuestions.flatMap((q) => [
				{ questionId: q.id, content: "Benar", code: "A", isCorrect: true },
				{ questionId: q.id, content: "Salah", code: "B", isCorrect: false },
			]),
		)
		.returning();

	return insertedQuestions.map((q) => {
		const choices = insertedChoices.filter((c) => c.questionId === q.id);
		const correct = choices.find((c) => c.isCorrect)!;
		const wrong = choices.find((c) => !c.isCorrect)!;
		return {
			questionId: q.id,
			correctChoiceId: correct.id,
			wrongChoiceId: wrong.id,
		};
	});
}

async function createTwoSubtestTryout(suffix: string, s1QuestionIds: number[], s2QuestionIds: number[]) {
	const [createdTryout] = await db
		.insert(tryout)
		.values({ title: `${runId}-${suffix}`, status: "published", category: "utbk" })
		.returning();
	createdTryoutIds.push(createdTryout!.id);

	const [s1, s2] = await db
		.insert(tryoutSubtest)
		.values([
			{ tryoutId: createdTryout!.id, name: "Subtest 1", duration: 30, order: 1 },
			{ tryoutId: createdTryout!.id, name: "Subtest 2", duration: 30, order: 2 },
		])
		.returning();

	const links = [
		...s1QuestionIds.map((questionId, idx) => ({ subtestId: s1!.id, questionId, order: idx + 1 })),
		...s2QuestionIds.map((questionId, idx) => ({ subtestId: s2!.id, questionId, order: idx + 1 })),
	];
	if (links.length > 0) {
		await db.insert(tryoutSubtestQuestion).values(links);
	}

	return { tryoutId: createdTryout!.id, s1: s1!, s2: s2! };
}

describe.skipIf(!enabled)("tryout concurrency and load integration", () => {
	afterAll(async () => {
		if (createdTryoutIds.length > 0) {
			await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
		}
		if (createdQuestionIds.length > 0) {
			await db.delete(question).where(inArray(question.id, createdQuestionIds));
		}
		if (createdUserIds.length > 0) {
			await db.delete(user).where(inArray(user.id, createdUserIds));
		}
	});

	test("handles 10 concurrent tryout.start calls for the same user without duplicate attempts", async () => {
		const [actor] = await createUsers("start-race", 1);
		const [q1] = await createQuestions("start-race", 1);
		const { tryoutId, s1 } = await createTwoSubtestTryout("start-race", [q1!.questionId], []);

		const results = await Promise.all(
			Array.from({ length: 10 }, () => call(appRouter.tryout.start, { id: tryoutId }, actor!.options)),
		);

		const attemptIds = new Set(results.map((r) => r.id));
		expect(attemptIds.size).toBe(1);
		expect(results.every((r) => r.attemptNumber === 1)).toBe(true);

		const attemptId = results[0]!.id;
		const attempts = await db
			.select()
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.tryoutId, tryoutId), eq(tryoutAttempt.userId, actor!.id)));
		expect(attempts).toHaveLength(1);
		expect(attempts[0]?.id).toBe(attemptId);
		expect(attempts[0]?.attemptNumber).toBe(1);

		const subtestAttempts = await db
			.select()
			.from(tryoutSubtestAttempt)
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptId));
		expect(subtestAttempts).toHaveLength(1);
		expect(subtestAttempts[0]?.subtestId).toBe(s1.id);
	});

	test("handles concurrent saveAnswer and toggleRaguRagu burst with exact persisted answers", async () => {
		const [actor] = await createUsers("answer-burst", 1);
		const questions = await createQuestions("answer-burst", 4);
		const { tryoutId } = await createTwoSubtestTryout(
			"answer-burst",
			questions.map((q) => q.questionId),
			[],
		);

		const started = await call(appRouter.tryout.start, { id: tryoutId }, actor!.options);

		const burstTasks = questions.flatMap((q, idx) => [
			call(
				appRouter.tryout.saveAnswer,
				{ tryoutId, questionId: q.questionId, answerType: "choice", selectedChoiceId: q.wrongChoiceId },
				actor!.options,
			),
			call(
				appRouter.tryout.saveAnswer,
				{ tryoutId, questionId: q.questionId, answerType: "choice", selectedChoiceId: q.correctChoiceId },
				actor!.options,
			),
			call(
				appRouter.tryout.saveAnswer,
				{ tryoutId, questionId: q.questionId, answerType: "choice", selectedChoiceId: q.wrongChoiceId },
				actor!.options,
			),
			...Array.from({ length: idx + 1 }, () =>
				call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId: q.questionId }, actor!.options),
			),
		]);
		const burstResults = await Promise.all(burstTasks);
		expect(burstResults.every((r) => r.success)).toBe(true);

		const expectedChoices = questions.map((q, idx) => ({
			questionId: q.questionId,
			selectedChoiceId: idx % 2 === 0 ? q.correctChoiceId : q.wrongChoiceId,
			expectedDoubtful: (idx + 1) % 2 === 1,
		}));

		const finalWrites = await Promise.all(
			expectedChoices.map((entry) =>
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId: entry.questionId, answerType: "choice", selectedChoiceId: entry.selectedChoiceId },
					actor!.options,
				),
			),
		);
		expect(finalWrites.every((r) => r.success)).toBe(true);

		const persisted = await db.select().from(tryoutUserAnswer).where(eq(tryoutUserAnswer.attemptId, started.id));
		expect(persisted).toHaveLength(questions.length);

		const byQuestion = new Map(persisted.map((row) => [row.questionId, row]));
		for (const expected of expectedChoices) {
			const row = byQuestion.get(expected.questionId);
			expect(row?.selectedChoiceId).toBe(expected.selectedChoiceId);
			expect(row?.isDoubtful).toBe(expected.expectedDoubtful);
		}
	});

	test("handles 10 concurrent submitSubtest calls with idempotent break transition and no duplicates", async () => {
		const [actor] = await createUsers("submit-storm", 1);
		const [q1, q2] = await createQuestions("submit-storm", 2);
		const { tryoutId, s1, s2 } = await createTwoSubtestTryout("submit-storm", [q1!.questionId], [q2!.questionId]);

		const started = await call(appRouter.tryout.start, { id: tryoutId }, actor!.options);
		await call(
			appRouter.tryout.saveAnswer,
			{ tryoutId, questionId: q1!.questionId, answerType: "choice", selectedChoiceId: q1!.correctChoiceId },
			actor!.options,
		);

		const responses = await Promise.all(
			Array.from({ length: 10 }, () =>
				call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, actor!.options),
			),
		);

		const first = responses[0]!;
		expect(first).toEqual({
			success: true,
			tryoutCompleted: false,
			nextSubtestId: s2.id,
			breakDeadline: expect.any(Date),
			autoCompletedByTimer: false,
		});
		for (const response of responses) {
			expect(response).toEqual(first);
		}

		const subtestAttempts = await db
			.select()
			.from(tryoutSubtestAttempt)
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
		expect(subtestAttempts).toHaveLength(1);
		expect(subtestAttempts[0]?.subtestId).toBe(s1.id);
		expect(subtestAttempts[0]?.status).toBe("finished");
		expect(subtestAttempts[0]?.autoSubmitted).toBe(false);

		const [attemptRow] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, started.id));
		expect(attemptRow?.status).toBe("ongoing");
		expect(attemptRow?.breakEndsAt?.getTime()).toBe(first.tryoutCompleted ? undefined : first.breakDeadline?.getTime());
	});

	test("runs 20 concurrent users through full exam lifecycle with isolated scores", async () => {
		const userCount = 20;
		const actors = await createUsers("lifecycle-storm", userCount);
		const questions = await createQuestions("lifecycle-storm", 4);
		const s1Questions = questions.slice(0, 2);
		const s2Questions = questions.slice(2, 4);
		const { tryoutId, s1, s2 } = await createTwoSubtestTryout(
			"lifecycle-storm",
			s1Questions.map((q) => q.questionId),
			s2Questions.map((q) => q.questionId),
		);

		const scorePatterns = [
			{ s1Correct: 2, s2Correct: 2, expectedScore: 1000 },
			{ s1Correct: 1, s2Correct: 2, expectedScore: 750 },
			{ s1Correct: 0, s2Correct: 1, expectedScore: 250 },
		] as const;

		const outcomes = await Promise.all(
			actors.map(async (actor, idx) => {
				const pattern = scorePatterns[idx % scorePatterns.length]!;
				const started = await call(appRouter.tryout.start, { id: tryoutId }, actor.options);

				for (let qIdx = 0; qIdx < s1Questions.length; qIdx++) {
					const q = s1Questions[qIdx]!;
					await call(
						appRouter.tryout.saveAnswer,
						{
							tryoutId,
							questionId: q.questionId,
							answerType: "choice",
							selectedChoiceId: qIdx < pattern.s1Correct ? q.correctChoiceId : q.wrongChoiceId,
						},
						actor.options,
					);
				}

				const sub1 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, actor.options);
				expect(sub1.tryoutCompleted).toBe(false);

				await call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, actor.options);

				for (let qIdx = 0; qIdx < s2Questions.length; qIdx++) {
					const q = s2Questions[qIdx]!;
					await call(
						appRouter.tryout.saveAnswer,
						{
							tryoutId,
							questionId: q.questionId,
							answerType: "choice",
							selectedChoiceId: qIdx < pattern.s2Correct ? q.correctChoiceId : q.wrongChoiceId,
						},
						actor.options,
					);
				}

				const sub2 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s2.id }, actor.options);
				const finalResult = await call(appRouter.tryout.result, { attemptId: started.id }, actor.options);

				return {
					attemptId: started.id,
					expectedScore: pattern.expectedScore,
					sub2,
					finalResult,
				};
			}),
		);

		expect(outcomes).toHaveLength(userCount);
		for (const outcome of outcomes) {
			expect(outcome.sub2).toEqual({
				success: true,
				tryoutCompleted: true,
				score: outcome.expectedScore,
				autoCompletedByTimer: false,
			});
			expect(outcome.finalResult.status).toBe("finished");
			expect(Number(outcome.finalResult.score)).toBe(outcome.expectedScore);
		}

		const attemptRows = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, tryoutId));
		expect(attemptRows).toHaveLength(userCount);
		expect(attemptRows.every((row) => row.status === "finished")).toBe(true);

		const subtestRows = await db
			.select()
			.from(tryoutSubtestAttempt)
			.where(
				inArray(
					tryoutSubtestAttempt.tryoutAttemptId,
					attemptRows.map((row) => row.id),
				),
			);
		expect(subtestRows).toHaveLength(userCount * 2);
		expect(subtestRows.every((row) => row.status === "finished")).toBe(true);
	}, 30_000);
});
