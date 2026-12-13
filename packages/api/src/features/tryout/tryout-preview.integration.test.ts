import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question } from "@bimbelbeta/db/schema/question";
import { tryout, tryoutAttempt, tryoutSubtest, tryoutSubtestQuestion } from "@bimbelbeta/db/schema/tryout";
import { call } from "@orpc/server";
import { and, eq, inArray } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const id = `tryout-preview-it-${crypto.randomUUID()}`;
const session = makeSession({ id, role: "user", tryoutCredits: 0 });
const options = { context: { session } };
const MISSING_ID = 2147483647;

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
				{ id: firstSubtestId, name: "Pertama", description: "Subtest awal", duration: 30, order: 1, questionCount: 2 },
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
