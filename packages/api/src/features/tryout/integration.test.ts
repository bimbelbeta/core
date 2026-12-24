import { afterAll, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import { transaction } from "@bimbelbeta/db/schema/transaction";
import {
	tryout,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { studyProgram, university, universityStudyProgram } from "@bimbelbeta/db/schema/university";
import { call } from "@orpc/server";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { Session } from "@/context";
import { runScheduledJobs } from "@/cron";
import { createDateIdCursor, encodeCursor } from "@/lib/pagination/cursor";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

describe("tryout", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `tryout-it-${crypto.randomUUID()}`;
	const session = makeSession({ id, role: "admin", tryoutCredits: 0 });
	const options = { context: { session } };
	const MISSING_ID = 2_147_483_647;
	let openTryoutId = 0;
	let closedTryoutId = 0;
	let scoredTryoutId = 0;
	let scoredAttemptId = 0;
	let sweepTryoutId = 0;
	const sweepTransactionId = `tryout-it-tx-${crypto.randomUUID()}`;
	const createdQuestionIds: number[] = [];

	describe.skipIf(!enabled)("tryout feature slice", () => {
		beforeAll(async () => {
			await db.insert(user).values({ id, name: id, email: session.user.email, role: "admin", tryoutCredits: 0 });
			const [open] = await db
				.insert(tryout)
				.values({ title: `${id} open`, status: "published", category: "utbk" })
				.returning();
			const [closed] = await db
				.insert(tryout)
				.values({
					title: `${id} closed`,
					status: "published",
					category: "utbk",
					endsAt: new Date(Date.now() - 86_400_000),
				})
				.returning();
			openTryoutId = open!.id;
			closedTryoutId = closed!.id;

			const [scored] = await db
				.insert(tryout)
				.values({ title: `${id} scored`, status: "published", category: "utbk" })
				.returning();
			scoredTryoutId = scored!.id;

			const [mappedSubtest, linearSubtest] = await db
				.insert(tryoutSubtest)
				.values([
					{ tryoutId: scoredTryoutId, name: "Mapped", duration: 30, order: 1, scoringMap: { "2": 400 } },
					{ tryoutId: scoredTryoutId, name: "Linear", duration: 30, order: 2, scoringMap: null },
				])
				.returning();

			const createdQuestions = await db
				.insert(question)
				.values(
					Array.from({ length: 5 }, (_, index) => ({
						type: "multiple_choice" as const,
						content: `${id} soal ${index + 1}`,
						discussion: "Pembahasan",
					})),
				)
				.returning();
			createdQuestionIds.push(...createdQuestions.map((row) => row.id));

			await db.insert(tryoutSubtestQuestion).values([
				{ subtestId: mappedSubtest!.id, questionId: createdQuestions[0]!.id, order: 1 },
				{ subtestId: mappedSubtest!.id, questionId: createdQuestions[1]!.id, order: 2 },
				{ subtestId: linearSubtest!.id, questionId: createdQuestions[2]!.id, order: 1 },
				{ subtestId: linearSubtest!.id, questionId: createdQuestions[3]!.id, order: 2 },
				{ subtestId: linearSubtest!.id, questionId: createdQuestions[4]!.id, order: 3 },
			]);

			const [scoredAttempt] = await db
				.insert(tryoutAttempt)
				.values({
					userId: id,
					tryoutId: scoredTryoutId,
					deadline: new Date("2100-01-01"),
					completedAt: new Date(),
					status: "finished",
					score: 450,
				})
				.returning();
			scoredAttemptId = scoredAttempt!.id;

			await db.insert(tryoutSubtestAttempt).values([
				{
					tryoutAttemptId: scoredAttemptId,
					subtestId: mappedSubtest!.id,
					deadline: new Date("2100-01-01"),
					completedAt: new Date(),
					status: "finished",
					score: 400,
				},
				{
					tryoutAttemptId: scoredAttemptId,
					subtestId: linearSubtest!.id,
					deadline: new Date("2100-01-01"),
					completedAt: new Date(),
					status: "finished",
					score: 500,
				},
			]);
		});

		afterAll(async () => {
			await db.delete(transaction).where(eq(transaction.id, sweepTransactionId));
			await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, closedTryoutId));
			await db.delete(tryout).where(eq(tryout.id, closedTryoutId));
			await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, openTryoutId));
			await db.delete(tryout).where(eq(tryout.id, openTryoutId));
			await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, scoredTryoutId));
			await db.delete(tryout).where(eq(tryout.id, scoredTryoutId));
			if (sweepTryoutId) await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, sweepTryoutId));
			if (sweepTryoutId) await db.delete(tryout).where(eq(tryout.id, sweepTryoutId));
			await db.delete(question).where(inArray(question.id, createdQuestionIds));
			await db.delete(user).where(eq(user.id, id));
		});

		test("reports the score against the tryout's real max, not a hardcoded 1000", async () => {
			const history = await call(appRouter.tryout.history, undefined, options);
			expect(history).toEqual([expect.objectContaining({ id: scoredAttemptId, score: 450, maxScore: 700 })]);

			const result = await call(appRouter.tryout.result, { attemptId: scoredAttemptId }, options);
			expect(result.maxScore).toBe(700);
		});

		test("still returns NOT_FOUND for a bad tryout or subtest id", async () => {
			await expect(call(appRouter.tryout.find, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
			await expect(call(appRouter.tryout.start, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			await expect(call(appRouter.admin.tryout.find, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			await expect(call(appRouter.admin.tryout.subtest.find, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Subtest tidak ditemukan",
			});
			await expect(call(appRouter.admin.tryout.attempts.list, { id: MISSING_ID }, options)).resolves.toMatchObject({
				items: [],
				pageInfo: { hasNextPage: false, hasPreviousPage: false },
			});
		});

		test("pages the member list by (startsAt, id) across tied and null startsAt values", async () => {
			const startsAt = new Date("2100-01-02");
			const created = [];
			const createdIds: number[] = [];
			try {
				for (let i = 0; i < 4; i++) {
					const [row] = await db
						.insert(tryout)
						.values({ title: `${id} paged ${i}`, status: "published", category: "utbk", startsAt })
						.returning();
					created.push(row!);
					createdIds.push(row!.id);
				}
				const [unscheduled] = await db
					.insert(tryout)
					.values({ title: `${id} paged unscheduled`, status: "published", category: "utbk" })
					.returning();
				created.push(unscheduled!);
				createdIds.push(unscheduled!.id);
				const [first, second, third, fourth] = created;

				const page1 = await call(
					appRouter.tryout.list,
					{ limit: 2, after: createDateIdCursor(startsAt, MISSING_ID) },
					options,
				);
				expect(page1.items.map((tryout) => tryout.id)).toEqual([fourth!.id, third!.id]);
				expect(page1.pageInfo.hasNextPage).toBe(true);

				const page2 = await call(
					appRouter.tryout.list,
					{ limit: 2, after: page1.pageInfo.endCursor ?? undefined },
					options,
				);
				expect(page2.items.map((tryout) => tryout.id)).toEqual([second!.id, first!.id]);

				const back = await call(
					appRouter.tryout.list,
					{ limit: 2, before: page2.pageInfo.startCursor ?? undefined },
					options,
				);
				expect(back.items.map((tryout) => tryout.id)).toEqual([fourth!.id, third!.id]);
				expect(back.pageInfo.hasPreviousPage).toBe(true);

				const listPage = (input: { limit: number; after?: string; before?: string }) =>
					call(appRouter.tryout.list, input, options);

				const walked: number[] = [];
				let cursor: string | null | undefined = createDateIdCursor(null, 0);
				for (let i = 0; i < 100; i++) {
					if (!cursor) break;
					const page = await listPage({ limit: 2, after: cursor });
					expect(page.items.every((tryout) => tryout.startsAt !== null)).toBe(true);
					walked.push(...page.items.map((tryout) => tryout.id));
					if (!page.pageInfo.hasNextPage) break;
					cursor = page.pageInfo.endCursor;
				}
				expect(walked.filter((wid) => createdIds.includes(wid))).toEqual([
					fourth!.id,
					third!.id,
					second!.id,
					first!.id,
				]);

				const backWalk: number[] = [];
				cursor = createDateIdCursor(null, 0);
				for (let i = 0; i < 100; i++) {
					if (!cursor) break;
					const page = await listPage({ limit: 2, before: cursor });
					expect(page.items.every((tryout) => tryout.startsAt === null)).toBe(true);
					backWalk.push(...page.items.map((tryout) => tryout.id));
					if (!page.pageInfo.hasPreviousPage) break;
					cursor = page.pageInfo.startCursor;
				}
				const knownNulls = backWalk.filter(
					(wid) => wid === unscheduled!.id || wid === closedTryoutId || wid === openTryoutId,
				);
				expect(knownNulls.sort((left, right) => left - right)).toEqual(
					[openTryoutId, closedTryoutId, unscheduled!.id].sort((left, right) => left - right),
				);
			} finally {
				if (created.length > 0) {
					await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdIds));
					await db.delete(tryout).where(inArray(tryout.id, createdIds));
				}
			}
		});

		test("a malformed cursor returns BAD_REQUEST", async () => {
			await expect(call(appRouter.tryout.list, { after: "bogus" }, options)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Kursor tidak valid",
			});
			await expect(
				call(appRouter.tryout.list, { after: encodeCursor("99999999999999999999:1") }, options),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Kursor tidak valid",
			});
		});

		test("starts any published tryout for free and surfaces it in tryout.active", async () => {
			const [freeTryout] = await db
				.insert(tryout)
				.values({ title: `${id} free-active`, status: "published", category: "sma" })
				.returning();
			try {
				await db.insert(tryoutSubtest).values([
					{ tryoutId: freeTryout!.id, name: "Subtest 1", duration: 30, order: 1 },
					{ tryoutId: freeTryout!.id, name: "Subtest 2", duration: 30, order: 2 },
				]);

				const started = await call(appRouter.tryout.start, { id: freeTryout!.id }, options);
				expect(started).toMatchObject({
					tryoutId: freeTryout!.id,
					usedCredit: false,
					usedAccessCode: false,
					submittedImageUrl: null,
				});

				const repeated = await call(appRouter.tryout.start, { id: freeTryout!.id, accessCode: "IGNORED" }, options);
				expect(repeated.id).toBe(started.id);

				const active = await call(appRouter.tryout.active, undefined, options);
				expect(active).toEqual(
					expect.arrayContaining([
						expect.objectContaining({
							id: freeTryout!.id,
							attemptId: started.id,
							attemptNumber: 1,
							title: `${id} free-active`,
							category: "sma",
							totalSubtests: 2,
							completedSubtests: 0,
							activeSubtestName: "Subtest 1",
							activeDeadline: expect.any(Date),
							breakDeadline: null,
						}),
					]),
				);
			} finally {
				await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, freeTryout!.id));
				await db.delete(tryout).where(eq(tryout.id, freeTryout!.id));
			}
		});

		test("filters tryout.list by level, category, and their intersection", async () => {
			const created = await db
				.insert(tryout)
				.values([
					{ title: `${id} sd`, status: "published", category: "sd" },
					{ title: `${id} smp`, status: "published", category: "smp" },
					{ title: `${id} sma`, status: "published", category: "sma" },
					{ title: `${id} utbk`, status: "published", category: "utbk" },
				])
				.returning();
			const createdIds = created.map((row) => row.id);
			const [sdRow, smpRow, smaRow, utbkRow] = created;
			try {
				const tka = await call(appRouter.tryout.list, { limit: 50, level: "tka" }, options);
				const tkaIds = tka.items.map((item) => item.id);
				expect(tkaIds).toContain(sdRow!.id);
				expect(tkaIds).toContain(smpRow!.id);
				expect(tkaIds).toContain(smaRow!.id);
				expect(tkaIds).not.toContain(utbkRow!.id);
				expect(tka.items.every((item) => ["sd", "smp", "sma"].includes(item.category))).toBe(true);

				const utbk = await call(appRouter.tryout.list, { limit: 50, level: "utbk" }, options);
				const utbkIds = utbk.items.map((item) => item.id);
				expect(utbkIds).toContain(utbkRow!.id);
				expect(utbkIds).not.toContain(sdRow!.id);
				expect(utbkIds).not.toContain(smpRow!.id);
				expect(utbkIds).not.toContain(smaRow!.id);
				expect(utbk.items.every((item) => item.category === "utbk")).toBe(true);

				const smpOnly = await call(appRouter.tryout.list, { limit: 50, category: "smp" }, options);
				expect(smpOnly.items.map((item) => item.id)).toContain(smpRow!.id);
				expect(smpOnly.items.every((item) => item.category === "smp")).toBe(true);

				const tkaSmp = await call(appRouter.tryout.list, { limit: 50, level: "tka", category: "smp" }, options);
				expect(tkaSmp.items.map((item) => item.id)).toContain(smpRow!.id);
				expect(tkaSmp.items.every((item) => item.category === "smp")).toBe(true);

				const impossible = await call(appRouter.tryout.list, { limit: 50, level: "utbk", category: "smp" }, options);
				expect(impossible.items).toEqual([]);
			} finally {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdIds));
				await db.delete(tryout).where(inArray(tryout.id, createdIds));
			}
		});

		test("still returns BAD_REQUEST for an expired window", async () => {
			await expect(
				call(appRouter.tryout.start, { id: closedTryoutId, imageUrl: "bukti.png" }, options),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tryout sudah selesai",
			});
			await expect(
				call(
					appRouter.admin.tryout.questionsBulk.bulkAddQuestionsToSubtest,
					{ subtestId: MISSING_ID, questionIds: [] },
					options,
				),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Question IDs tidak boleh kosong",
			});
		});

		test("sweeps expired attempts, lapsed premium, and stale pending payments", async () => {
			const [sweepTryout] = await db
				.insert(tryout)
				.values({ title: `${id} sweep`, status: "published", category: "utbk" })
				.returning();
			sweepTryoutId = sweepTryout!.id;

			const [sweepSubtest] = await db
				.insert(tryoutSubtest)
				.values({ tryoutId: sweepTryoutId, name: "Sweep", duration: 30, order: 1 })
				.returning();
			await db
				.insert(tryoutSubtestQuestion)
				.values({ subtestId: sweepSubtest!.id, questionId: createdQuestionIds[0]!, order: 1 });

			const expiredAt = new Date(Date.now() - 60_000);
			const [expiredAttempt] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId: sweepTryoutId, deadline: expiredAt })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: expiredAttempt!.id, subtestId: sweepSubtest!.id, deadline: expiredAt });

			await db
				.insert(transaction)
				.values({ id: sweepTransactionId, userId: id, status: "pending", expiresAt: expiredAt });

			const summary = await runScheduledJobs();

			expect(summary.finalizedAttempts).toBeGreaterThanOrEqual(1);
			expect(summary.failedAttemptIds).toEqual([]);
			expect(summary.failedTransactions).toBeGreaterThanOrEqual(1);

			const [attempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, expiredAttempt!.id));
			expect(attempt).toMatchObject({ status: "finished", completedAt: expect.any(Date) });

			const [subtestAttempt] = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, expiredAttempt!.id));
			expect(subtestAttempt).toMatchObject({ status: "finished", completedAt: expect.any(Date) });

			const [payment] = await db.select().from(transaction).where(eq(transaction.id, sweepTransactionId));
			expect(payment).toMatchObject({ status: "failed", failureCode: "payment_expired" });
		});
	});
});

describe("preview", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `tryout-preview-it-${crypto.randomUUID()}`;
	const session = makeSession({ id, role: "user", tryoutCredits: 0 });
	const options = { context: { session } };
	const MISSING_ID = 2_147_483_647;

	const createdTryoutIds: number[] = [];
	const createdQuestionIds: number[] = [];
	let publishedTryoutId = 0;
	let draftTryoutId = 0;
	let archivedTryoutId = 0;
	let firstSubtestId = 0;
	let secondSubtestId = 0;
	let thirdSubtestId = 0;

	describe.skipIf(!enabled)("tryout preview integration", () => {
		beforeAll(async () => {
			await db.insert(user).values({ id, name: id, email: session.user.email, role: "user", tryoutCredits: 0 });

			const [published] = await db
				.insert(tryout)
				.values({
					title: `${id} published`,
					description: "Paket preview",
					passingGrade: 650,
					status: "published",
					category: "utbk",
				})
				.returning();
			publishedTryoutId = published!.id;
			createdTryoutIds.push(publishedTryoutId);

			const [draft] = await db
				.insert(tryout)
				.values({ title: `${id} draft`, status: "draft", category: "utbk" })
				.returning();
			draftTryoutId = draft!.id;
			createdTryoutIds.push(draftTryoutId);

			const [archived] = await db
				.insert(tryout)
				.values({ title: `${id} archived`, status: "archived", category: "utbk" })
				.returning();
			archivedTryoutId = archived!.id;
			createdTryoutIds.push(archivedTryoutId);

			const insertedSubtests = await db
				.insert(tryoutSubtest)
				.values([
					{ tryoutId: publishedTryoutId, name: "Ketiga", description: null, duration: 15, order: 3 },
					{ tryoutId: publishedTryoutId, name: "Pertama", description: "Subtest awal", duration: 30, order: 1 },
					{ tryoutId: publishedTryoutId, name: "Kedua", description: "Kosong", duration: 20, order: 2 },
				])
				.returning();

			const byOrder = new Map(insertedSubtests.map((row) => [row.order, row.id]));
			firstSubtestId = byOrder.get(1)!;
			secondSubtestId = byOrder.get(2)!;
			thirdSubtestId = byOrder.get(3)!;

			const createdQuestions = await db
				.insert(question)
				.values(
					Array.from({ length: 5 }, (_, index) => ({
						type: "multiple_choice" as const,
						content: `${id} soal ${index + 1}`,
						discussion: "Pembahasan",
					})),
				)
				.returning();
			createdQuestionIds.push(...createdQuestions.map((row) => row.id));

			await db.insert(tryoutSubtestQuestion).values([
				{ subtestId: firstSubtestId, questionId: createdQuestions[0]!.id, order: 1 },
				{ subtestId: firstSubtestId, questionId: createdQuestions[1]!.id, order: 2 },
				{ subtestId: thirdSubtestId, questionId: createdQuestions[2]!.id, order: 1 },
				{ subtestId: thirdSubtestId, questionId: createdQuestions[3]!.id, order: 2 },
				{ subtestId: thirdSubtestId, questionId: createdQuestions[4]!.id, order: 3 },
			]);
		});

		afterAll(async () => {
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
				await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
			}
			if (createdQuestionIds.length > 0) {
				await db.delete(question).where(inArray(question.id, createdQuestionIds));
			}
			await db.delete(user).where(eq(user.id, id));
		});

		test("returns ordered subtests with exact questionCount including 0-question subtests and creates no attempt", async () => {
			const preview = await call(appRouter.tryout.preview, { id: publishedTryoutId }, options);

			expect(preview).toEqual({
				id: publishedTryoutId,
				title: `${id} published`,
				description: "Paket preview",
				category: "utbk",
				passingGrade: 650,
				startsAt: null,
				endsAt: null,
				isOpen: true,
				attemptId: null,
				attemptNumber: null,
				attemptStatus: null,
				subtests: [
					{
						id: firstSubtestId,
						name: "Pertama",
						description: "Subtest awal",
						duration: 30,
						order: 1,
						questionCount: 2,
					},
					{ id: secondSubtestId, name: "Kedua", description: "Kosong", duration: 20, order: 2, questionCount: 0 },
					{ id: thirdSubtestId, name: "Ketiga", description: null, duration: 15, order: 3, questionCount: 3 },
				],
			});

			const attempts = await db
				.select()
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, publishedTryoutId), eq(tryoutAttempt.userId, id)));
			expect(attempts).toHaveLength(0);
		});

		test("reflects ongoing and finished attempt status after start and submit", async () => {
			const started = await call(appRouter.tryout.start, { id: publishedTryoutId }, options);

			const ongoingPreview = await call(appRouter.tryout.preview, { id: publishedTryoutId }, options);
			expect(ongoingPreview).toMatchObject({
				attemptId: started.id,
				attemptNumber: 1,
				attemptStatus: "ongoing",
			});

			await call(appRouter.tryout.submitTryout, { tryoutId: publishedTryoutId }, options);

			const finishedPreview = await call(appRouter.tryout.preview, { id: publishedTryoutId }, options);
			expect(finishedPreview).toMatchObject({
				attemptId: started.id,
				attemptNumber: 1,
				attemptStatus: "finished",
			});
		});

		test("rejects draft, archived, and missing tryouts with NOT_FOUND", async () => {
			await expect(call(appRouter.tryout.preview, { id: draftTryoutId }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
			await expect(call(appRouter.tryout.preview, { id: archivedTryoutId }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
			await expect(call(appRouter.tryout.preview, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
		});
	});
});

describe("load", () => {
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
		const users = Array.from({ length: count }, (_, index) => {
			const id = `${runId}-${prefix}-${index}`;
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
				Array.from({ length: count }, (_, index) => ({
					type: "multiple_choice" as const,
					content: `${runId}-${prefix}-q-${index}`,
					discussion: "Pembahasan",
				})),
			)
			.returning();

		for (const question of insertedQuestions) {
			createdQuestionIds.push(question.id);
		}

		const insertedChoices = await db
			.insert(questionChoice)
			.values(
				insertedQuestions.flatMap((question) => [
					{ questionId: question.id, content: "Benar", code: "A", isCorrect: true },
					{ questionId: question.id, content: "Salah", code: "B", isCorrect: false },
				]),
			)
			.returning();

		return insertedQuestions.map((question) => {
			const choices = insertedChoices.filter((choice) => choice.questionId === question.id);
			const correct = choices.find((choice) => choice.isCorrect)!;
			const wrong = choices.find((choice) => !choice.isCorrect)!;
			return {
				questionId: question.id,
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
			...s1QuestionIds.map((questionId, index) => ({ subtestId: s1!.id, questionId, order: index + 1 })),
			...s2QuestionIds.map((questionId, index) => ({ subtestId: s2!.id, questionId, order: index + 1 })),
		];
		if (links.length > 0) {
			await db.insert(tryoutSubtestQuestion).values(links);
		}

		return { tryoutId: createdTryout!.id, s1: s1!, s2: s2! };
	}

	describe.skipIf(!enabled)("tryout concurrency and load integration", () => {
		afterAll(async () => {
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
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

			const attemptIds = new Set(results.map((result) => result.id));
			expect(attemptIds.size).toBe(1);
			expect(results.every((result) => result.attemptNumber === 1)).toBe(true);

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
				questions.map((question) => question.questionId),
				[],
			);

			const started = await call(appRouter.tryout.start, { id: tryoutId }, actor!.options);

			const burstTasks = questions.flatMap((question, index) => [
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId: question.questionId, answerType: "choice", selectedChoiceId: question.wrongChoiceId },
					actor!.options,
				),
				call(
					appRouter.tryout.saveAnswer,
					{
						tryoutId,
						questionId: question.questionId,
						answerType: "choice",
						selectedChoiceId: question.correctChoiceId,
					},
					actor!.options,
				),
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId: question.questionId, answerType: "choice", selectedChoiceId: question.wrongChoiceId },
					actor!.options,
				),
				...Array.from({ length: index + 1 }, () =>
					call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId: question.questionId }, actor!.options),
				),
			]);
			const burstResults = await Promise.all(burstTasks);
			expect(burstResults.every((result) => result.success)).toBe(true);

			const expectedChoices = questions.map((question, index) => ({
				questionId: question.questionId,
				selectedChoiceId: index % 2 === 0 ? question.correctChoiceId : question.wrongChoiceId,
				expectedDoubtful: (index + 1) % 2 === 1,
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
			expect(finalWrites.every((result) => result.success)).toBe(true);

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
			expect(attemptRow?.breakEndsAt?.getTime()).toBe(
				first.tryoutCompleted ? undefined : first.breakDeadline?.getTime(),
			);
		});

		test("runs 20 concurrent users through full exam lifecycle with isolated scores", async () => {
			const userCount = 20;
			const actors = await createUsers("lifecycle-storm", userCount);
			const questions = await createQuestions("lifecycle-storm", 4);
			const s1Questions = questions.slice(0, 2);
			const s2Questions = questions.slice(2, 4);
			const { tryoutId, s1, s2 } = await createTwoSubtestTryout(
				"lifecycle-storm",
				s1Questions.map((question) => question.questionId),
				s2Questions.map((question) => question.questionId),
			);

			const scorePatterns = [
				{ s1Correct: 2, s2Correct: 2, expectedScore: 1000 },
				{ s1Correct: 1, s2Correct: 2, expectedScore: 750 },
				{ s1Correct: 0, s2Correct: 1, expectedScore: 250 },
			] as const;

			const outcomes = await Promise.all(
				actors.map(async (actor, index) => {
					const pattern = scorePatterns[index % scorePatterns.length]!;
					const started = await call(appRouter.tryout.start, { id: tryoutId }, actor.options);

					for (let questionIndex = 0; questionIndex < s1Questions.length; questionIndex++) {
						const question = s1Questions[questionIndex]!;
						await call(
							appRouter.tryout.saveAnswer,
							{
								tryoutId,
								questionId: question.questionId,
								answerType: "choice",
								selectedChoiceId: questionIndex < pattern.s1Correct ? question.correctChoiceId : question.wrongChoiceId,
							},
							actor.options,
						);
					}

					const sub1 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, actor.options);
					expect(sub1.tryoutCompleted).toBe(false);

					await call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, actor.options);

					for (let questionIndex = 0; questionIndex < s2Questions.length; questionIndex++) {
						const question = s2Questions[questionIndex]!;
						await call(
							appRouter.tryout.saveAnswer,
							{
								tryoutId,
								questionId: question.questionId,
								answerType: "choice",
								selectedChoiceId: questionIndex < pattern.s2Correct ? question.correctChoiceId : question.wrongChoiceId,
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
});

describe("timer", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `tryout-timer-it-${crypto.randomUUID()}`;
	const session = makeSession({ id, tryoutCredits: 0 });
	const options = { context: { session } };
	const createdTryoutIds: number[] = [];
	let questionId = 0;
	let correctChoiceId = 0;

	async function setupTwoSubtestTryout(suffix: string, attachQuestionToSecond = false) {
		const [createdTryout] = await db
			.insert(tryout)
			.values({ title: `${id}-${suffix}`, status: "published", category: "utbk" })
			.returning();
		createdTryoutIds.push(createdTryout!.id);

		const [s1, s2] = await db
			.insert(tryoutSubtest)
			.values([
				{ tryoutId: createdTryout!.id, name: "Subtest 1", duration: 30, order: 1 },
				{ tryoutId: createdTryout!.id, name: "Subtest 2", duration: 30, order: 2 },
			])
			.returning();

		await db
			.insert(tryoutSubtestQuestion)
			.values({ subtestId: attachQuestionToSecond ? s2!.id : s1!.id, questionId, order: 1 });

		return { tryoutId: createdTryout!.id, s1: s1!, s2: s2! };
	}

	describe.skipIf(!enabled)("tryout timer and auto-finish integration", () => {
		beforeAll(async () => {
			await db.insert(user).values({ id, name: id, email: session.user.email, role: "user", tryoutCredits: 0 });
			const [createdQuestion] = await db
				.insert(question)
				.values({ type: "multiple_choice", content: `${id} soal`, discussion: "Pembahasan" })
				.returning();
			questionId = createdQuestion!.id;
			const [correct] = await db
				.insert(questionChoice)
				.values([
					{ questionId, content: "Benar", code: "A", isCorrect: true },
					{ questionId, content: "Salah", code: "B", isCorrect: false },
				])
				.returning();
			correctChoiceId = correct!.id;
		});

		afterAll(async () => {
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
				await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
			}
			if (questionId) await db.delete(question).where(eq(question.id, questionId));
			await db.delete(user).where(eq(user.id, id));
		});

		test("marks late submitSubtest auto_submitted=true, pins completed_at to deadline, and retries idempotently", async () => {
			const { tryoutId, s1, s2 } = await setupTwoSubtestTryout("late-nonfinal");
			const startedAt = new Date(Date.now() - 35 * 60_000);
			const s1Deadline = new Date(Date.now() - 5 * 60_000);
			const attemptDeadline = new Date(s1Deadline.getTime() + 31 * 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt, deadline: attemptDeadline })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, startedAt, deadline: s1Deadline });

			const first = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);
			expect(first).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: s2.id,
				breakDeadline: null,
				autoCompletedByTimer: true,
			});

			const rows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id));
			const firstRow = rows.find((row) => row.subtestId === s1.id)!;
			const secondRow = rows.find((row) => row.subtestId === s2.id)!;
			expect(firstRow.status).toBe("finished");
			expect(firstRow.autoSubmitted).toBe(true);
			expect(firstRow.completedAt?.getTime()).toBe(s1Deadline.getTime());
			expect(secondRow.status).toBe("ongoing");
			expect(secondRow.autoSubmitted).toBe(false);
			expect(secondRow.startedAt.getTime()).toBe(s1Deadline.getTime() + 60_000);
			expect(secondRow.deadline.getTime()).toBe(attemptDeadline.getTime());

			const retry = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);
			expect(retry).toEqual(first);
		});

		test("completes final subtest expiry past attempt.deadline, scores, and retries idempotently", async () => {
			const { tryoutId, s1, s2 } = await setupTwoSubtestTryout("late-final", true);
			const startedAt = new Date(Date.now() - 65 * 60_000);
			const s1Deadline = new Date(Date.now() - 35 * 60_000);
			const s2Deadline = new Date(Date.now() - 5 * 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt, deadline: s2Deadline })
				.returning();
			await db.insert(tryoutSubtestAttempt).values([
				{
					tryoutAttemptId: attemptRow!.id,
					subtestId: s1.id,
					startedAt,
					deadline: s1Deadline,
					completedAt: s1Deadline,
					status: "finished",
					autoSubmitted: false,
				},
				{
					tryoutAttemptId: attemptRow!.id,
					subtestId: s2.id,
					startedAt: s1Deadline,
					deadline: s2Deadline,
				},
			]);
			await db
				.insert(tryoutUserAnswer)
				.values({ attemptId: attemptRow!.id, questionId, selectedChoiceId: correctChoiceId });

			const first = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s2.id }, options);
			expect(first).toEqual({ success: true, tryoutCompleted: true, score: 1000, autoCompletedByTimer: true });

			const [savedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, attemptRow!.id));
			expect(savedAttempt?.status).toBe("finished");
			expect(Number(savedAttempt?.score)).toBe(1000);
			expect(savedAttempt?.completedAt?.getTime()).toBe(s2Deadline.getTime());

			const [savedS2] = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id))
				.then((rows) => rows.filter((row) => row.subtestId === s2.id));
			expect(savedS2?.status).toBe("finished");
			expect(savedS2?.autoSubmitted).toBe(true);
			expect(savedS2?.completedAt?.getTime()).toBe(s2Deadline.getTime());

			const retry = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s2.id }, options);
			expect(retry).toEqual(first);
		});

		test("supports idempotent retries for manual non-final and final subtest submissions", async () => {
			const { tryoutId, s1, s2 } = await setupTwoSubtestTryout("manual-idempotent");
			const started = await call(appRouter.tryout.start, { id: tryoutId }, options);
			await call(
				appRouter.tryout.saveAnswer,
				{ tryoutId, questionId, answerType: "choice", selectedChoiceId: correctChoiceId },
				options,
			);

			const submit1 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);
			expect(submit1).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: s2.id,
				breakDeadline: expect.any(Date),
				autoCompletedByTimer: false,
			});
			const retry1 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);
			expect(retry1).toEqual(submit1);

			await call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, options);
			const submit2 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s2.id }, options);
			expect(submit2).toEqual({ success: true, tryoutCompleted: true, score: 1000, autoCompletedByTimer: false });
			const retry2 = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s2.id }, options);
			expect(retry2).toEqual(submit2);

			const rows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
			expect(rows.every((row) => row.autoSubmitted === false)).toBe(true);
		});

		test("handles find expiry, find+submit race, and concurrent submitSubtest calls cleanly", async () => {
			const { tryoutId: raceTryoutId, s1, s2 } = await setupTwoSubtestTryout("race");
			const startedAt = new Date(Date.now() - 35 * 60_000);
			const s1Deadline = new Date(Date.now() - 5 * 60_000);
			const attemptDeadline = new Date(Date.now() + 25 * 60_000);

			const [raceAttempt] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId: raceTryoutId, startedAt, deadline: attemptDeadline })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: raceAttempt!.id, subtestId: s1.id, startedAt, deadline: s1Deadline });

			const [foundRace, submitRace] = await Promise.all([
				call(appRouter.tryout.find, { id: raceTryoutId }, options),
				call(appRouter.tryout.submitSubtest, { tryoutId: raceTryoutId, subtestId: s1.id }, options),
			]);
			expect(submitRace).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: s2.id,
				breakDeadline: null,
				autoCompletedByTimer: true,
			});
			expect(foundRace.currentSubtest?.id).toBe(s2.id);

			const afterFind = await call(appRouter.tryout.find, { id: raceTryoutId }, options);
			expect(afterFind.autoSubmittedSubtestId).toBeNull();
			expect(afterFind.currentSubtest?.id).toBe(s2.id);

			await db
				.update(tryoutSubtestAttempt)
				.set({ deadline: new Date(Date.now() - 1000) })
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, raceAttempt!.id));

			const [concurrentA, concurrentB] = await Promise.all([
				call(appRouter.tryout.submitSubtest, { tryoutId: raceTryoutId, subtestId: s2.id }, options),
				call(appRouter.tryout.submitSubtest, { tryoutId: raceTryoutId, subtestId: s2.id }, options),
			]);
			expect(concurrentA).toEqual({ success: true, tryoutCompleted: true, score: 0, autoCompletedByTimer: true });
			expect(concurrentB).toEqual(concurrentA);

			const finishedFind = await call(appRouter.tryout.find, { id: raceTryoutId }, options);
			expect(finishedFind.attempt.status).toBe("finished");
			expect(finishedFind.currentSubtest).toBeNull();
			expect(finishedFind.autoSubmittedSubtestId).toBeNull();

			const { tryoutId: findOnlyId, s1: fs1, s2: fs2 } = await setupTwoSubtestTryout("find-expiry");
			const findS1Deadline = new Date(Date.now() - 10_000);
			const [getAttemptByTryoutIdAndUserId] = await db
				.insert(tryoutAttempt)
				.values({
					userId: id,
					tryoutId: findOnlyId,
					startedAt,
					deadline: new Date(findS1Deadline.getTime() + 31 * 60_000),
				})
				.returning();
			await db.insert(tryoutSubtestAttempt).values({
				tryoutAttemptId: getAttemptByTryoutIdAndUserId!.id,
				subtestId: fs1.id,
				startedAt,
				deadline: findS1Deadline,
			});

			const firstFind = await call(appRouter.tryout.find, { id: findOnlyId }, options);
			expect(firstFind.autoSubmittedSubtestId).toBe(fs1.id);
			expect(firstFind.currentSubtest?.id).toBe(fs2.id);
			expect(firstFind.currentSubtest?.status).toBe("not_started");
			await call(appRouter.tryout.startSubtest, { tryoutId: findOnlyId, subtestId: fs2.id }, options);
			const secondFind = await call(appRouter.tryout.find, { id: findOnlyId }, options);
			expect(secondFind.autoSubmittedSubtestId).toBeNull();
		});

		test("enforces strict 0-second saveAnswer and toggleRaguRagu cutoff with zero mutations", async () => {
			const { tryoutId, s1 } = await setupTwoSubtestTryout("cutoff");
			const exactDeadline = new Date(Date.now() + 60_000);
			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, deadline: new Date(exactDeadline.getTime() + 60_000) })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, deadline: exactDeadline });

			setSystemTime(exactDeadline);
			try {
				await expect(
					call(
						appRouter.tryout.saveAnswer,
						{ tryoutId, questionId, answerType: "choice", selectedChoiceId: correctChoiceId },
						options,
					),
				).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Batas waktu subtest telah habis" });
				await expect(call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId }, options)).rejects.toMatchObject({
					code: "BAD_REQUEST",
					message: "Batas waktu subtest telah habis",
				});
			} finally {
				setSystemTime();
			}

			expect(
				await db.select().from(tryoutUserAnswer).where(eq(tryoutUserAnswer.attemptId, attemptRow!.id)),
			).toHaveLength(0);
		});

		test("rejects saveAnswer and toggleRaguRagu for a question outside the ongoing subtest with zero mutations", async () => {
			const { tryoutId } = await setupTwoSubtestTryout("foreign-question", true);
			const started = await call(appRouter.tryout.start, { id: tryoutId }, options);

			await expect(
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId, answerType: "choice", selectedChoiceId: correctChoiceId },
					options,
				),
			).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Soal tidak termasuk dalam subtes yang sedang aktif" });
			await expect(call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId }, options)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Soal tidak termasuk dalam subtes yang sedang aktif",
			});

			expect(await db.select().from(tryoutUserAnswer).where(eq(tryoutUserAnswer.attemptId, started.id))).toHaveLength(
				0,
			);
		});

		test("rejects saveAnswer and toggleRaguRagu while a break is active even with an ongoing subtest", async () => {
			const { tryoutId, s1 } = await setupTwoSubtestTryout("break-guard");
			const now = Date.now();
			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, deadline: new Date(now + 3_600_000), breakEndsAt: new Date(now + 60_000) })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, deadline: new Date(now + 1_800_000) });

			await expect(
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId, answerType: "choice", selectedChoiceId: correctChoiceId },
					options,
				),
			).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Subtes belum dimulai" });
			await expect(call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId }, options)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtes belum dimulai",
			});

			expect(
				await db.select().from(tryoutUserAnswer).where(eq(tryoutUserAnswer.attemptId, attemptRow!.id)),
			).toHaveLength(0);
		});

		test("start opens the first subtest with its own duration and find reports question counts", async () => {
			const { tryoutId, s1, s2 } = await setupTwoSubtestTryout("start-first-subtest");
			const started = await call(appRouter.tryout.start, { id: tryoutId }, options);
			if (!("overallDeadline" in started) || !started.overallDeadline) {
				throw new Error("expected an overallDeadline on a new attempt");
			}

			const [firstSubtestAttempt] = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
			expect(firstSubtestAttempt).toMatchObject({ subtestId: s1.id, status: "ongoing" });
			expect(started.overallDeadline.getTime() - firstSubtestAttempt!.deadline.getTime()).toBe((30 + 1) * 60_000);

			const found = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(found.subtests.map((subtest) => [subtest.id, subtest.questionCount])).toEqual([
				[s1.id, 1],
				[s2.id, 0],
			]);
			expect(found.currentSubtest?.deadline?.getTime()).toBe(firstSubtestAttempt!.deadline.getTime());
		});

		test("runScheduledJobs cron sweep marks expired ongoing subtests auto_submitted=true", async () => {
			const { tryoutId, s1 } = await setupTwoSubtestTryout("cron-sweep");
			const expiredAt = new Date(Date.now() - 60_000);
			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, deadline: expiredAt })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, deadline: expiredAt });
			await db
				.insert(tryoutUserAnswer)
				.values({ attemptId: attemptRow!.id, questionId, selectedChoiceId: correctChoiceId });

			const summary = await runScheduledJobs();
			expect(summary.finalizedAttempts).toBeGreaterThanOrEqual(1);

			const [savedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, attemptRow!.id));
			expect(savedAttempt?.status).toBe("finished");
			expect(Number(savedAttempt?.score)).toBe(1000);

			const [savedSubtest] = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id));
			expect(savedSubtest).toMatchObject({ status: "finished", autoSubmitted: true });
		});
	});
});

describe("break", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `tryout-break-it-${crypto.randomUUID()}`;
	const session = makeSession({ id, tryoutCredits: 0 });
	const options = { context: { session } };
	const createdTryoutIds: number[] = [];
	const createdQuestionIds: number[] = [];
	const questionCorrectChoiceId = new Map<number, number>();

	async function setupScoredTryout(suffix: string, durations: number[]) {
		const [createdTryout] = await db
			.insert(tryout)
			.values({ title: `${id}-${suffix}`, status: "published", category: "utbk" })
			.returning();
		createdTryoutIds.push(createdTryout!.id);

		const insertedSubtests = await db
			.insert(tryoutSubtest)
			.values(
				durations.map((duration, index) => ({
					tryoutId: createdTryout!.id,
					name: `Subtest ${index + 1}`,
					duration,
					order: index + 1,
				})),
			)
			.returning();

		const pairs = insertedSubtests.map((st, index) => ({
			subtestId: st.id,
			questionId: createdQuestionIds[index]!,
			order: 1,
		}));
		await db.insert(tryoutSubtestQuestion).values(pairs);

		return { tryoutId: createdTryout!.id, subtests: insertedSubtests };
	}

	function wholeSecondAgo(minutesAgo: number, secondsOffset = 0) {
		return new Date(Math.floor((Date.now() - minutesAgo * 60_000 - secondsOffset * 1000) / 1000) * 1000);
	}

	describe.skipIf(!enabled)("tryout inter-subtest break integration", () => {
		beforeAll(async () => {
			await db.insert(user).values({ id, name: id, email: session.user.email, role: "user", tryoutCredits: 0 });
			for (let i = 0; i < 4; i++) {
				const [insertedQuestion] = await db
					.insert(question)
					.values({ type: "multiple_choice", content: `${id} soal ${i + 1}`, discussion: "Pembahasan" })
					.returning();
				createdQuestionIds.push(insertedQuestion!.id);
				const [correct] = await db
					.insert(questionChoice)
					.values([
						{ questionId: insertedQuestion!.id, content: "Benar", code: "A", isCorrect: true },
						{ questionId: insertedQuestion!.id, content: "Salah", code: "B", isCorrect: false },
					])
					.returning();
				questionCorrectChoiceId.set(insertedQuestion!.id, correct!.id);
			}
		});

		afterAll(async () => {
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
				await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
			}
			if (createdQuestionIds.length > 0) await db.delete(question).where(inArray(question.id, createdQuestionIds));
			await db.delete(user).where(eq(user.id, id));
		});

		test("enters 60s break with no next subtest row, rejects answers, surfaces in active, and supports early skip", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("break-skip", [30, 30]);
			const [s1, s2] = [subtests[0]!, subtests[1]!];
			const q2 = createdQuestionIds[1]!;

			const started = await call(appRouter.tryout.start, { id: tryoutId }, options);
			expect(started.deadline.getTime() - started.startedAt.getTime()).toBeGreaterThanOrEqual(60 * 60_000);
			expect(started.deadline.getTime() - started.startedAt.getTime()).toBeLessThanOrEqual(61 * 60_000 + 2000);

			const submitted = await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);
			expect(submitted).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: s2.id,
				breakDeadline: expect.any(Date),
				autoCompletedByTimer: false,
			});

			const breakRows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
			expect(breakRows).toHaveLength(1);
			expect(breakRows[0]?.subtestId).toBe(s1.id);

			const foundBreak = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(foundBreak.currentSubtest).toMatchObject({
				id: s2.id,
				questions: [],
				deadline: null,
				status: "not_started",
			});
			expect(foundBreak.breakDeadline).toEqual(expect.any(Date));
			expect(foundBreak.autoSubmittedSubtestId).toBeNull();
			expect(foundBreak.completedSubtests).toBe(1);

			const activeList = await call(appRouter.tryout.active, undefined, options);
			expect(activeList).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						id: tryoutId,
						attemptId: started.id,
						totalSubtests: 2,
						completedSubtests: 1,
						activeSubtestName: s2.name,
						activeDeadline: null,
						breakDeadline: foundBreak.breakDeadline,
					}),
				]),
			);

			await expect(
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId: q2, answerType: "choice", selectedChoiceId: questionCorrectChoiceId.get(q2)! },
					options,
				),
			).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Subtes belum dimulai" });
			await expect(call(appRouter.tryout.toggleRaguRagu, { tryoutId, questionId: q2 }, options)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtes belum dimulai",
			});
			expect(await db.select().from(tryoutUserAnswer).where(eq(tryoutUserAnswer.attemptId, started.id))).toHaveLength(
				0,
			);

			const skipped = await call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, options);
			expect(skipped.subtestId).toBe(s2.id);
			expect(skipped.status).toBe("ongoing");
			expect(skipped.deadline.getTime() - skipped.startedAt.getTime()).toBe(30 * 60_000);

			const [updatedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, started.id));
			expect(updatedAttempt?.breakEndsAt).toBeNull();
			expect(updatedAttempt?.deadline.getTime()).toBe(skipped.deadline.getTime());

			await expect(
				call(
					appRouter.tryout.saveAnswer,
					{ tryoutId, questionId: q2, answerType: "choice", selectedChoiceId: questionCorrectChoiceId.get(q2)! },
					options,
				),
			).resolves.toEqual({ success: true });

			const foundOngoing = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(foundOngoing.breakDeadline).toBeNull();
			expect(foundOngoing.currentSubtest).toMatchObject({ id: s2.id, status: "ongoing" });
			expect(foundOngoing.currentSubtest?.questions).toHaveLength(1);
		});

		test("preserves autoSubmittedSubtestId during timeout break and clears it after startSubtest", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("timeout-break", [30, 30]);
			const [s1, s2] = [subtests[0]!, subtests[1]!];
			const startedAt = wholeSecondAgo(30, 10);
			const s1Deadline = wholeSecondAgo(0, 10);
			const expectedBreakEnd = new Date(s1Deadline.getTime() + 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({
					userId: id,
					tryoutId,
					startedAt,
					deadline: new Date(expectedBreakEnd.getTime() + 30 * 60_000),
				})
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, startedAt, deadline: s1Deadline });

			const firstFind = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(firstFind.autoSubmittedSubtestId).toBe(s1.id);
			expect(firstFind.breakDeadline?.getTime()).toBe(expectedBreakEnd.getTime());
			expect(firstFind.currentSubtest).toMatchObject({ id: s2.id, status: "not_started", deadline: null });

			const secondFind = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(secondFind.autoSubmittedSubtestId).toBe(s1.id);

			await call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, options);
			const afterStartFind = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(afterStartFind.autoSubmittedSubtestId).toBeNull();
			expect(afterStartFind.breakDeadline).toBeNull();
			expect(afterStartFind.currentSubtest).toMatchObject({ id: s2.id, status: "ongoing" });
		});

		test("chain-advances 45 minutes offline into subtest 4 with full duration", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("offline-45m", [15, 15, 15, 15]);
			const [s1, s2, s3, s4] = [subtests[0]!, subtests[1]!, subtests[2]!, subtests[3]!];
			const baseTime = wholeSecondAgo(60);
			const s1Deadline = new Date(baseTime.getTime() + 15 * 60_000);
			const overallDeadline = new Date(baseTime.getTime() + 63 * 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt: baseTime, deadline: overallDeadline })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, startedAt: baseTime, deadline: s1Deadline });

			const found = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(found.breakDeadline).toBeNull();
			expect(found.autoSubmittedSubtestId).toBeNull();
			expect(found.completedSubtests).toBe(3);
			expect(found.currentSubtest).toMatchObject({
				id: s4.id,
				status: "ongoing",
				deadline: overallDeadline,
			});
			expect(found.currentSubtest?.questions).toHaveLength(1);

			const rows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id));
			expect(rows).toHaveLength(4);
			expect(rows.find((row) => row.subtestId === s2.id)).toMatchObject({ status: "finished", autoSubmitted: true });
			expect(rows.find((row) => row.subtestId === s3.id)).toMatchObject({ status: "finished", autoSubmitted: true });
			const s4Row = rows.find((row) => row.subtestId === s4.id)!;
			expect(s4Row.status).toBe("ongoing");
			expect(s4Row.deadline.getTime() - s4Row.startedAt.getTime()).toBe(15 * 60_000);
		});

		test("chain-finishes 3 hours offline with full-subtest score averaging and clears autoSubmittedSubtestId on reopen", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("offline-3h", [15, 15, 15, 15]);
			const [s1, s4] = [subtests[0]!, subtests[3]!];
			const q1 = createdQuestionIds[0]!;
			const baseTime = wholeSecondAgo(180);
			const s1Deadline = new Date(baseTime.getTime() + 15 * 60_000);
			const overallDeadline = new Date(baseTime.getTime() + 63 * 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt: baseTime, deadline: overallDeadline })
				.returning();
			await db
				.insert(tryoutSubtestAttempt)
				.values({ tryoutAttemptId: attemptRow!.id, subtestId: s1.id, startedAt: baseTime, deadline: s1Deadline });
			await db
				.insert(tryoutUserAnswer)
				.values({ attemptId: attemptRow!.id, questionId: q1, selectedChoiceId: questionCorrectChoiceId.get(q1)! });

			const firstFind = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(firstFind.attempt.status).toBe("finished");
			expect(firstFind.attempt.score).toBe(250);
			expect(firstFind.currentSubtest).toBeNull();
			expect(firstFind.breakDeadline).toBeNull();
			expect(firstFind.autoSubmittedSubtestId).toBe(s4.id);
			expect(firstFind.completedSubtests).toBe(4);

			const reopenFind = await call(appRouter.tryout.find, { id: tryoutId }, options);
			expect(reopenFind.attempt.status).toBe("finished");
			expect(reopenFind.attempt.score).toBe(250);
			expect(reopenFind.autoSubmittedSubtestId).toBeNull();
		});

		test("handles concurrent find and startSubtest cleanly when break ends", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("concurrent-break-end", [30, 30]);
			const [s1, s2] = [subtests[0]!, subtests[1]!];
			const startedAt = wholeSecondAgo(31, 5);
			const s1Ended = wholeSecondAgo(1, 5);
			const breakEndsAt = wholeSecondAgo(0, 5);
			const s2Deadline = new Date(breakEndsAt.getTime() + 30 * 60_000);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt, breakEndsAt, deadline: s2Deadline })
				.returning();
			await db.insert(tryoutSubtestAttempt).values({
				tryoutAttemptId: attemptRow!.id,
				subtestId: s1.id,
				startedAt,
				deadline: s1Ended,
				completedAt: s1Ended,
				status: "finished",
				autoSubmitted: false,
			});

			const [found, startedSubtest] = await Promise.all([
				call(appRouter.tryout.find, { id: tryoutId }, options),
				call(appRouter.tryout.startSubtest, { tryoutId, subtestId: s2.id }, options),
			]);

			expect(found.breakDeadline).toBeNull();
			expect(found.currentSubtest).toMatchObject({ id: s2.id, status: "ongoing", deadline: s2Deadline });
			expect(startedSubtest).toMatchObject({
				subtestId: s2.id,
				status: "ongoing",
				startedAt: breakEndsAt,
				deadline: s2Deadline,
			});

			const rows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id));
			expect(rows).toHaveLength(2);
			const [savedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, attemptRow!.id));
			expect(savedAttempt?.breakEndsAt).toBeNull();
		});

		test("submitTryout during a break finishes the attempt, clears the break, and closes the unstarted subtest", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("submit-during-break", [30, 30]);
			const [s1, s2] = [subtests[0]!, subtests[1]!];
			const q1 = createdQuestionIds[0]!;

			const started = await call(appRouter.tryout.start, { id: tryoutId }, options);
			await call(
				appRouter.tryout.saveAnswer,
				{ tryoutId, questionId: q1, answerType: "choice", selectedChoiceId: questionCorrectChoiceId.get(q1)! },
				options,
			);
			await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: s1.id }, options);

			expect(await call(appRouter.tryout.submitTryout, { tryoutId }, options)).toEqual({ success: true, score: 500 });

			const [savedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, started.id));
			expect(savedAttempt).toMatchObject({ status: "finished", breakEndsAt: null, score: 500 });
			const subtestRows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, started.id));
			expect(subtestRows.find((row) => row.subtestId === s1.id)).toMatchObject({ status: "finished", score: 1000 });
			expect(subtestRows.find((row) => row.subtestId === s2.id)).toMatchObject({
				status: "finished",
				autoSubmitted: false,
				score: 0,
			});
		});

		test("scores complex-choice answers on submit, requiring every correct choice and no wrong one", async () => {
			const complexQuestions = await db
				.insert(question)
				.values(
					[1, 2].map((num) => ({
						type: "multiple_choice_complex" as const,
						content: `${id} soal kompleks ${num}`,
						discussion: "Pembahasan",
					})),
				)
				.returning();
			createdQuestionIds.push(...complexQuestions.map((row) => row.id));
			const choices = await db
				.insert(questionChoice)
				.values(
					complexQuestions.flatMap((row) => [
						{ questionId: row.id, content: "Benar 1", code: "A", isCorrect: true },
						{ questionId: row.id, content: "Benar 2", code: "B", isCorrect: true },
						{ questionId: row.id, content: "Salah", code: "C", isCorrect: false },
					]),
				)
				.returning();
			const choiceId = (questionId: number, code: string) =>
				choices.find((choice) => choice.questionId === questionId && choice.code === code)!.id;

			const [createdTryout] = await db
				.insert(tryout)
				.values({ title: `${id}-complex`, status: "published", category: "utbk" })
				.returning();
			createdTryoutIds.push(createdTryout!.id);
			const [subtest] = await db
				.insert(tryoutSubtest)
				.values({ tryoutId: createdTryout!.id, name: "Kompleks", duration: 30, order: 1 })
				.returning();
			await db
				.insert(tryoutSubtestQuestion)
				.values(
					complexQuestions.map((row, index) => ({ subtestId: subtest!.id, questionId: row.id, order: index + 1 })),
				);

			const [allCorrect, missingOne] = [complexQuestions[0]!.id, complexQuestions[1]!.id];
			const tryoutId = createdTryout!.id;
			await call(appRouter.tryout.start, { id: tryoutId }, options);
			await call(
				appRouter.tryout.saveAnswer,
				{
					tryoutId,
					questionId: allCorrect,
					answerType: "complex",
					selectedChoiceIds: [choiceId(allCorrect, "A"), choiceId(allCorrect, "B")],
				},
				options,
			);
			await call(
				appRouter.tryout.saveAnswer,
				{
					tryoutId,
					questionId: missingOne,
					answerType: "complex",
					selectedChoiceIds: [choiceId(missingOne, "A")],
				},
				options,
			);

			expect(await call(appRouter.tryout.submitSubtest, { tryoutId, subtestId: subtest!.id }, options)).toMatchObject({
				tryoutCompleted: true,
				score: 500,
			});
		});

		test("runScheduledJobs cron sweep inserts missing unstarted subtests before averaging scores", async () => {
			const { tryoutId, subtests } = await setupScoredTryout("cron-missing-subtest", [30, 30]);
			const [s1, s2] = [subtests[0]!, subtests[1]!];
			const q1 = createdQuestionIds[0]!;
			const expiredAt = wholeSecondAgo(5);

			const [attemptRow] = await db
				.insert(tryoutAttempt)
				.values({ userId: id, tryoutId, startedAt: wholeSecondAgo(66), deadline: expiredAt })
				.returning();
			await db.insert(tryoutSubtestAttempt).values({
				tryoutAttemptId: attemptRow!.id,
				subtestId: s1.id,
				startedAt: wholeSecondAgo(66),
				deadline: expiredAt,
			});
			await db
				.insert(tryoutUserAnswer)
				.values({ attemptId: attemptRow!.id, questionId: q1, selectedChoiceId: questionCorrectChoiceId.get(q1)! });

			const summary = await runScheduledJobs();
			expect(summary.finalizedAttempts).toBeGreaterThanOrEqual(1);

			const [savedAttempt] = await db.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, attemptRow!.id));
			expect(savedAttempt?.status).toBe("finished");
			expect(savedAttempt?.breakEndsAt).toBeNull();
			expect(Number(savedAttempt?.score)).toBe(500);

			const subtestRows = await db
				.select()
				.from(tryoutSubtestAttempt)
				.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptRow!.id));
			expect(subtestRows).toHaveLength(2);
			expect(subtestRows.find((row) => row.subtestId === s1.id)).toMatchObject({
				status: "finished",
				autoSubmitted: true,
			});
			expect(subtestRows.find((row) => row.subtestId === s2.id)).toMatchObject({
				status: "finished",
				autoSubmitted: true,
			});
		});
	});
});

describe("retake", () => {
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
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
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
});

describe("ranking", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `tryout-ranking-it-${crypto.randomUUID()}`;
	const now = new Date();
	const t1 = new Date("2025-06-15T10:00:00.000Z");
	const t2 = new Date("2025-06-15T10:05:00.000Z");
	const deadline = new Date("2100-01-01T00:00:00.000Z");

	function makeOptions(userId: string, role: "user" | "admin" = "user") {
		const session = {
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
				id: `${userId}-session`,
				userId,
				token: `${userId}-token`,
				expiresAt: deadline,
				createdAt: now,
				updatedAt: now,
				ipAddress: null,
				userAgent: null,
			},
		} satisfies Session;
		return { context: { session } };
	}

	const userIds = Array.from({ length: 10 }, (_, index) => `${id}-u${index + 1}`);
	const adminUserId = `${id}-admin`;
	const createdTryoutIds: number[] = [];
	const createdUniversityIds: number[] = [];
	const createdStudyProgramIds: number[] = [];

	let publishedTryoutId = 0;
	let archivedTryoutId = 0;
	let draftTryoutId = 0;
	let uniAId = 0;
	let uniBId = 0;
	let progAId = 0;
	let progBId = 0;

	const attemptIdsByKey: Record<string, number> = {};

	describe.skipIf(!enabled)("tryout ranking and admin attempt rank integration", () => {
		beforeAll(async () => {
			const [uniA, uniB] = await db
				.insert(university)
				.values([
					{ name: `${id} Uni A`, slug: `${id}-uni-a` },
					{ name: `${id} Uni B`, slug: `${id}-uni-b` },
				])
				.returning();
			const [progA, progB] = await db
				.insert(studyProgram)
				.values([
					{ name: `${id} Prog A`, slug: `${id}-prog-a` },
					{ name: `${id} Prog B`, slug: `${id}-prog-b` },
				])
				.returning();
			uniAId = uniA!.id;
			uniBId = uniB!.id;
			progAId = progA!.id;
			progBId = progB!.id;
			createdUniversityIds.push(uniAId, uniBId);
			createdStudyProgramIds.push(progAId, progBId);

			await db.insert(universityStudyProgram).values([
				{ universityId: uniAId, studyProgramId: progAId },
				{ universityId: uniBId, studyProgramId: progBId },
			]);

			await db.insert(user).values([
				{
					id: userIds[0]!,
					name: `${id} Alice Alpha`,
					email: `${userIds[0]}@example.com`,
					targetUniversityId: uniAId,
					targetStudyProgramId: progAId,
				},
				{
					id: userIds[1]!,
					name: `${id} Budi Beta`,
					email: `${userIds[1]}@example.com`,
					targetUniversityId: uniBId,
					targetStudyProgramId: progBId,
				},
				{
					id: userIds[2]!,
					name: `${id} Citra Gamma`,
					email: `${userIds[2]}@example.com`,
					targetUniversityId: uniAId,
					targetStudyProgramId: progAId,
				},
				{
					id: userIds[3]!,
					name: `${id} Dina Delta`,
					email: `${userIds[3]}@example.com`,
					targetUniversityId: uniAId,
				},
				{
					id: userIds[4]!,
					name: `${id} Eko Epsilon`,
					email: `${userIds[4]}@example.com`,
				},
				{
					id: userIds[5]!,
					name: `${id} Fajar Zeta`,
					email: `${userIds[5]}@example.com`,
					targetUniversityId: uniBId,
				},
				{
					id: userIds[6]!,
					name: `${id} Gina Revoked`,
					email: `${userIds[6]}@example.com`,
					targetUniversityId: uniAId,
				},
				{
					id: userIds[7]!,
					name: `${id} Hadi Ongoing`,
					email: `${userIds[7]}@example.com`,
					targetUniversityId: uniAId,
				},
				{
					id: userIds[8]!,
					name: `${id} Indra NullScore`,
					email: `${userIds[8]}@example.com`,
					targetUniversityId: uniAId,
				},
				{
					id: userIds[9]!,
					name: `${id} Joko NoAttempt`,
					email: `${userIds[9]}@example.com`,
				},
				{
					id: adminUserId,
					name: `${id} Admin`,
					email: `${adminUserId}@example.com`,
					role: "admin",
				},
			]);

			const [publishedTryout, archivedTryout, draftTryout] = await db
				.insert(tryout)
				.values([
					{ title: `${id} Published`, category: "utbk", status: "published" },
					{ title: `${id} Archived`, category: "utbk", status: "archived" },
					{ title: `${id} Draft`, category: "utbk", status: "draft" },
				])
				.returning();
			publishedTryoutId = publishedTryout!.id;
			archivedTryoutId = archivedTryout!.id;
			draftTryoutId = draftTryout!.id;
			createdTryoutIds.push(publishedTryoutId, archivedTryoutId, draftTryoutId);

			const insertedAttempts = await db
				.insert(tryoutAttempt)
				.values([
					{
						userId: userIds[0]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: 900.5,
						isRevoked: false,
					},
					{
						userId: userIds[1]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t2,
						status: "finished",
						score: 900.5,
						isRevoked: false,
					},
					{
						userId: userIds[2]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: 750.25,
						isRevoked: false,
					},
					{
						userId: userIds[3]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: 750.25,
						isRevoked: false,
					},
					{
						userId: userIds[4]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: null,
						status: "finished",
						score: 750.25,
						isRevoked: false,
					},
					{
						userId: userIds[5]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: 600,
						isRevoked: false,
					},
					{
						userId: userIds[5]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 2,
						deadline,
						completedAt: t2,
						status: "finished",
						score: 999.99,
						isRevoked: false,
					},
					{
						userId: userIds[6]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: 999,
						isRevoked: true,
					},
					{
						userId: userIds[7]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: null,
						status: "ongoing",
						score: null,
						isRevoked: false,
					},
					{
						userId: userIds[8]!,
						tryoutId: publishedTryoutId,
						attemptNumber: 1,
						deadline,
						completedAt: t1,
						status: "finished",
						score: null,
						isRevoked: false,
					},
				])
				.returning();

			const keys = ["u1", "u2", "u3", "u4", "u5", "u6", "u6Retake", "u7Revoked", "u8Ongoing", "u9NullScore"];
			keys.forEach((key, index) => {
				attemptIdsByKey[key] = insertedAttempts[index]!.id;
			});

			await db.insert(tryoutAttempt).values({
				userId: userIds[0]!,
				tryoutId: archivedTryoutId,
				attemptNumber: 1,
				deadline,
				completedAt: t1,
				status: "finished",
				score: 820,
				isRevoked: false,
			});
		});

		afterAll(async () => {
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
				await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
			}
			await db.delete(user).where(inArray(user.id, [...userIds, adminUserId]));
			if (createdUniversityIds.length > 0) {
				await db.delete(university).where(inArray(university.id, createdUniversityIds));
			}
			if (createdStudyProgramIds.length > 0) {
				await db.delete(studyProgram).where(inArray(studyProgram.id, createdStudyProgramIds));
			}
		});

		test("computes global dense_rank with deterministic tie-breaking and excludes retakes, ongoing, revoked, and null-score attempts", async () => {
			const result = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 20 },
				makeOptions(userIds[2]!),
			);

			expect(result.items).toEqual([
				{
					rank: 1,
					userId: userIds[0]!,
					name: `${id} Alice Alpha`,
					targetUniversityName: `${id} Uni A`,
					targetStudyProgramName: `${id} Prog A`,
					score: 900.5,
				},
				{
					rank: 1,
					userId: userIds[1]!,
					name: `${id} Budi Beta`,
					targetUniversityName: `${id} Uni B`,
					targetStudyProgramName: `${id} Prog B`,
					score: 900.5,
				},
				{
					rank: 2,
					userId: userIds[2]!,
					name: `${id} Citra Gamma`,
					targetUniversityName: `${id} Uni A`,
					targetStudyProgramName: `${id} Prog A`,
					score: 750.25,
				},
				{
					rank: 2,
					userId: userIds[3]!,
					name: `${id} Dina Delta`,
					targetUniversityName: `${id} Uni A`,
					targetStudyProgramName: null,
					score: 750.25,
				},
				{
					rank: 2,
					userId: userIds[4]!,
					name: `${id} Eko Epsilon`,
					targetUniversityName: null,
					targetStudyProgramName: null,
					score: 750.25,
				},
				{
					rank: 3,
					userId: userIds[5]!,
					name: `${id} Fajar Zeta`,
					targetUniversityName: `${id} Uni B`,
					targetStudyProgramName: null,
					score: 600,
				},
			]);

			expect(result.myRank).toEqual({
				rank: 2,
				score: 750.25,
				totalParticipants: 6,
				percentile: 50,
			});
		});

		test("computes myRank percentile accurately for top tied users, retake users, and returns null for ineligible callers", async () => {
			const topUser = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 1 },
				makeOptions(userIds[1]!),
			);
			expect(topUser.myRank).toEqual({
				rank: 1,
				score: 900.5,
				totalParticipants: 6,
				percentile: 17,
			});

			const retakeUser = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 1 },
				makeOptions(userIds[5]!),
			);
			expect(retakeUser.myRank).toEqual({
				rank: 3,
				score: 600,
				totalParticipants: 6,
				percentile: 100,
			});

			const revokedUser = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 1 },
				makeOptions(userIds[6]!),
			);
			expect(revokedUser.myRank).toBeNull();
			expect(revokedUser.items).toEqual([]);

			const noAttemptUser = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 1 },
				makeOptions(userIds[9]!),
			);
			expect(noAttemptUser.myRank).toBeNull();
			expect(noAttemptUser.items).toEqual([]);
		});

		test("preserves global rank and myRank when filtering by universityId or search", async () => {
			const byUni = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, universityId: uniBId },
				makeOptions(userIds[2]!),
			);
			expect(byUni.items.map((item) => ({ userId: item.userId, rank: item.rank }))).toEqual([
				{ userId: userIds[1]!, rank: 1 },
				{ userId: userIds[5]!, rank: 3 },
			]);
			expect(byUni.myRank).toEqual({
				rank: 2,
				score: 750.25,
				totalParticipants: 6,
				percentile: 50,
			});

			const bySearch = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, search: "  dina  " },
				makeOptions(userIds[5]!),
			);
			expect(bySearch.items.map((item) => ({ userId: item.userId, rank: item.rank }))).toEqual([
				{ userId: userIds[3]!, rank: 2 },
			]);
			expect(bySearch.myRank).toEqual({
				rank: 3,
				score: 600,
				totalParticipants: 6,
				percentile: 100,
			});
		});

		test("paginates forward and backward across tied scores and null completedAt without skips or duplicates", async () => {
			const expectedUserOrder = [userIds[0]!, userIds[1]!, userIds[2]!, userIds[3]!, userIds[4]!, userIds[5]!];
			const forwardPages: string[][] = [];
			const pageCursors: { start: string | null; end: string | null }[] = [];

			let after: string | undefined;
			for (let step = 0; step < 5; step++) {
				const page = await call(
					appRouter.tryout.ranking,
					{ id: publishedTryoutId, limit: 2, ...(after ? { after } : null) },
					makeOptions(userIds[0]!),
				);
				forwardPages.push(page.items.map((item) => item.userId));
				pageCursors.push({ start: page.pageInfo.startCursor, end: page.pageInfo.endCursor });
				if (!page.pageInfo.hasNextPage) break;
				after = page.pageInfo.endCursor ?? undefined;
			}

			expect(forwardPages).toEqual([
				[expectedUserOrder[0]!, expectedUserOrder[1]!],
				[expectedUserOrder[2]!, expectedUserOrder[3]!],
				[expectedUserOrder[4]!, expectedUserOrder[5]!],
			]);

			const backToPage2 = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 2, before: pageCursors[2]!.start! },
				makeOptions(userIds[0]!),
			);
			expect(backToPage2.items.map((item) => item.userId)).toEqual([expectedUserOrder[2]!, expectedUserOrder[3]!]);
			expect(backToPage2.pageInfo.hasPreviousPage).toBe(true);
			expect(backToPage2.pageInfo.hasNextPage).toBe(true);

			const backToPage1 = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 2, before: backToPage2.pageInfo.startCursor! },
				makeOptions(userIds[0]!),
			);
			expect(backToPage1.items.map((item) => item.userId)).toEqual([expectedUserOrder[0]!, expectedUserOrder[1]!]);
			expect(backToPage1.pageInfo.hasPreviousPage).toBe(false);
			expect(backToPage1.pageInfo.hasNextPage).toBe(true);

			const forwardFromNull = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 1, after: pageCursors[2]!.start! },
				makeOptions(userIds[0]!),
			);
			expect(forwardFromNull.items.map((item) => item.userId)).toEqual([expectedUserOrder[5]!]);

			const backFromLastToNull = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 2, before: pageCursors[2]!.end! },
				makeOptions(userIds[0]!),
			);
			expect(backFromLastToNull.items.map((item) => item.userId)).toEqual([
				expectedUserOrder[3]!,
				expectedUserOrder[4]!,
			]);
		});

		test("allows archived tryouts and rejects draft or nonexistent tryouts", async () => {
			const archived = await call(appRouter.tryout.ranking, { id: archivedTryoutId }, makeOptions(userIds[0]!));
			expect(archived.items).toHaveLength(1);
			expect(archived.myRank).toEqual({
				rank: 1,
				score: 820,
				totalParticipants: 1,
				percentile: 100,
			});

			await expect(
				call(appRouter.tryout.ranking, { id: draftTryoutId }, makeOptions(userIds[0]!)),
			).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});

			await expect(
				call(appRouter.tryout.ranking, { id: 2_147_483_647 }, makeOptions(userIds[0]!)),
			).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
		});

		test("populates exact global ranks across pages in admin.tryout.attempts.list and matches admin.tryout.attempts.export eligibility", async () => {
			const adminOptions = makeOptions(adminUserId, "admin");
			const allListRanks = new Map<number, number | null>();

			let after: string | undefined;
			for (let step = 0; step < 10; step++) {
				const page = await call(
					appRouter.admin.tryout.attempts.list,
					{ id: publishedTryoutId, limit: 2, ...(after ? { after } : null) },
					adminOptions,
				);
				for (const item of page.items) {
					allListRanks.set(item.attempt.id, item.attempt.rank);
				}
				if (!page.pageInfo.hasNextPage) break;
				after = page.pageInfo.endCursor ?? undefined;
			}

			expect(allListRanks.get(attemptIdsByKey.u1!)).toBe(1);
			expect(allListRanks.get(attemptIdsByKey.u2!)).toBe(1);
			expect(allListRanks.get(attemptIdsByKey.u3!)).toBe(2);
			expect(allListRanks.get(attemptIdsByKey.u4!)).toBe(2);
			expect(allListRanks.get(attemptIdsByKey.u5!)).toBe(2);
			expect(allListRanks.get(attemptIdsByKey.u6!)).toBe(3);
			expect(allListRanks.get(attemptIdsByKey.u6Retake!)).toBeNull();
			expect(allListRanks.get(attemptIdsByKey.u7Revoked!)).toBeNull();
			expect(allListRanks.get(attemptIdsByKey.u8Ongoing!)).toBeNull();
			expect(allListRanks.get(attemptIdsByKey.u9NullScore!)).toBeNull();

			const exported = await call(
				appRouter.admin.tryout.attempts.export,
				{ id: publishedTryoutId, includeRetakes: true },
				adminOptions,
			);
			const exportRanks = new Map(exported.rows.map((row) => [row.attemptId, row.rank]));
			expect(exportRanks).toEqual(allListRanks);
		});
	});
});

describe("score recalculation", () => {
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
		const rows = await db
			.select()
			.from(tryoutSubtestAttempt)
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptId));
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
			if (createdTryoutIds.length > 0) {
				await db.delete(tryoutAttempt).where(inArray(tryoutAttempt.tryoutId, createdTryoutIds));
				await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
			}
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
				.values([
					{ tryoutAttemptId: attempt4Ongoing!.id, subtestId: s1!.id, deadline, status: "ongoing", score: null },
				]);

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
});

describe("admin export", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `admin-export-${crypto.randomUUID()}`;
	const now = new Date();
	const session = makeSession({ id, role: "admin", tryoutCredits: 0 });
	const options = { context: { session } };
	const participantIds = [`${id}-first`, `${id}-second`];
	const questionIds: number[] = [];
	let tryoutId = 0;
	let universityId = 0;
	let studyProgramId = 0;

	describe.skipIf(!enabled)("admin tryout attempt export", () => {
		beforeAll(async () => {
			const [targetUniversity] = await db
				.insert(university)
				.values({ name: `${id} University`, slug: `${id}-university` })
				.returning();
			const [targetStudyProgram] = await db
				.insert(studyProgram)
				.values({ name: `${id} Program`, slug: `${id}-program` })
				.returning();
			universityId = targetUniversity!.id;
			studyProgramId = targetStudyProgram!.id;
			await db.insert(universityStudyProgram).values({ universityId, studyProgramId });
			await db.insert(user).values([
				{
					id: participantIds[0]!,
					name: `${id} First`,
					email: `${id}-first@example.com`,
					targetUniversityId: universityId,
					targetStudyProgramId: studyProgramId,
				},
				{ id: participantIds[1]!, name: `${id} Second`, email: `${id}-second@example.com` },
			]);

			const [createdTryout] = await db
				.insert(tryout)
				.values({ title: `${id} Tryout`, category: "utbk", status: "published" })
				.returning();
			tryoutId = createdTryout!.id;
			const [firstSubtest, secondSubtest] = await db
				.insert(tryoutSubtest)
				.values([
					{ tryoutId, name: "Penalaran", duration: 30, order: 1 },
					{ tryoutId, name: "Literasi", duration: 30, order: 2 },
				])
				.returning();
			const [multipleChoice, complexChoice, essay] = await db
				.insert(question)
				.values([
					{ type: "multiple_choice", content: `${id} choice`, discussion: "Pembahasan" },
					{ type: "multiple_choice_complex", content: `${id} complex`, discussion: "Pembahasan" },
					{
						type: "essay",
						content: `${id} essay`,
						discussion: "Pembahasan",
						essayCorrectAnswer: "Jawaban Acuan",
					},
				])
				.returning();
			questionIds.push(multipleChoice!.id, complexChoice!.id, essay!.id);
			const [choiceCorrect, choiceWrong, complexCorrectOne, complexCorrectTwo, complexWrong] = await db
				.insert(questionChoice)
				.values([
					{ questionId: multipleChoice!.id, code: "A", content: "Benar", isCorrect: true },
					{ questionId: multipleChoice!.id, code: "B", content: "Salah", isCorrect: false },
					{ questionId: complexChoice!.id, code: "A", content: "Benar 1", isCorrect: true },
					{ questionId: complexChoice!.id, code: "B", content: "Benar 2", isCorrect: true },
					{ questionId: complexChoice!.id, code: "C", content: "Salah", isCorrect: false },
				])
				.returning();
			await db.insert(tryoutSubtestQuestion).values([
				{ subtestId: firstSubtest!.id, questionId: multipleChoice!.id, order: 1 },
				{ subtestId: firstSubtest!.id, questionId: complexChoice!.id, order: 2 },
				{ subtestId: secondSubtest!.id, questionId: essay!.id, order: 1 },
			]);

			const deadline = new Date("2100-01-01");
			const [firstAttempt, secondAttempt, retake] = await db
				.insert(tryoutAttempt)
				.values([
					{
						userId: participantIds[0]!,
						tryoutId,
						deadline,
						completedAt: now,
						status: "finished",
						score: 800,
					},
					{
						userId: participantIds[1]!,
						tryoutId,
						deadline,
						completedAt: now,
						status: "finished",
						score: 600,
					},
					{
						userId: participantIds[0]!,
						tryoutId,
						attemptNumber: 2,
						deadline,
						completedAt: now,
						status: "finished",
						score: 999,
					},
				])
				.returning();
			await db.insert(tryoutSubtestAttempt).values([
				{
					tryoutAttemptId: firstAttempt!.id,
					subtestId: firstSubtest!.id,
					deadline,
					completedAt: now,
					status: "finished",
					score: 700,
				},
				{
					tryoutAttemptId: firstAttempt!.id,
					subtestId: secondSubtest!.id,
					deadline,
					completedAt: now,
					status: "finished",
					score: 900,
				},
				{
					tryoutAttemptId: secondAttempt!.id,
					subtestId: firstSubtest!.id,
					deadline,
					completedAt: now,
					status: "finished",
					score: 600,
				},
				{
					tryoutAttemptId: retake!.id,
					subtestId: firstSubtest!.id,
					deadline,
					completedAt: now,
					status: "finished",
					score: 999,
				},
			]);
			await db.insert(tryoutUserAnswer).values([
				{ attemptId: firstAttempt!.id, questionId: multipleChoice!.id, selectedChoiceId: choiceCorrect!.id },
				{
					attemptId: firstAttempt!.id,
					questionId: complexChoice!.id,
					selectedChoiceIds: [complexCorrectOne!.id, complexCorrectTwo!.id],
				},
				{ attemptId: firstAttempt!.id, questionId: essay!.id, essayAnswer: " jawaban acuan " },
				{ attemptId: secondAttempt!.id, questionId: multipleChoice!.id, selectedChoiceId: choiceWrong!.id },
				{
					attemptId: retake!.id,
					questionId: complexChoice!.id,
					selectedChoiceIds: [complexCorrectOne!.id, complexWrong!.id],
				},
			]);
		});

		afterAll(async () => {
			if (tryoutId) await db.delete(tryoutAttempt).where(eq(tryoutAttempt.tryoutId, tryoutId));
			if (tryoutId) await db.delete(tryout).where(eq(tryout.id, tryoutId));
			if (questionIds.length > 0) await db.delete(question).where(inArray(question.id, questionIds));
			await db.delete(user).where(inArray(user.id, participantIds));
			if (universityId) await db.delete(university).where(eq(university.id, universityId));
			if (studyProgramId) await db.delete(studyProgram).where(eq(studyProgram.id, studyProgramId));
		});

		test("exports relational attempt data, scores, and official ranks without retakes", async () => {
			const result = await call(appRouter.admin.tryout.attempts.export, { id: tryoutId }, options);

			expect(result.tryout).toEqual({ id: tryoutId, title: `${id} Tryout`, category: "utbk" });
			expect(result.subtests.map((subtest) => [subtest.name, subtest.order])).toEqual([
				["Penalaran", 1],
				["Literasi", 2],
			]);
			expect(result.rows).toHaveLength(2);
			expect(result.rows[0]).toMatchObject({
				attemptNumber: 1,
				rank: 1,
				userId: participantIds[0],
				targetUniversityName: `${id} University`,
				targetStudyProgramName: `${id} Program`,
				totalScore: 800,
				subtestScores: [
					{ score: 700, correctCount: 2, questionCount: 2 },
					{ score: 900, correctCount: 1, questionCount: 1 },
				],
			});
			expect(result.rows[1]).toMatchObject({
				attemptNumber: 1,
				rank: 2,
				userId: participantIds[1],
				targetUniversityName: null,
				targetStudyProgramName: null,
				totalScore: 600,
				subtestScores: [{ score: 600, correctCount: 0, questionCount: 2 }],
			});
		});

		test("includes retakes only when requested without assigning them an official rank", async () => {
			const result = await call(
				appRouter.admin.tryout.attempts.export,
				{ id: tryoutId, includeRetakes: true },
				options,
			);

			expect(result.rows).toHaveLength(3);
			expect(result.rows[2]).toMatchObject({
				attemptNumber: 2,
				rank: null,
				totalScore: 999,
				subtestScores: [{ score: 999, correctCount: 0, questionCount: 2 }],
			});
		});

		test("rejects an export for a missing tryout", async () => {
			await expect(call(appRouter.admin.tryout.attempts.export, { id: 2_147_483_647 }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
		});
	});
});
