import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { tryout, tryoutAttempt } from "@bimbelbeta/db/schema/tryout";
import { studyProgram, university, universityStudyProgram } from "@bimbelbeta/db/schema/university";
import { call } from "@orpc/server";
import { inArray } from "drizzle-orm";
import type { Session } from "@/context";
import { appRouter } from "@/routers";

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
		if (createdTryoutIds.length > 0) await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
		await db.delete(user).where(inArray(user.id, [...userIds, adminUserId]));
		if (createdUniversityIds.length > 0) {
			await db.delete(university).where(inArray(university.id, createdUniversityIds));
		}
		if (createdStudyProgramIds.length > 0) {
			await db.delete(studyProgram).where(inArray(studyProgram.id, createdStudyProgramIds));
		}
	});

	test("computes global dense_rank with deterministic tie-breaking and excludes retakes, ongoing, revoked, and null-score attempts", async () => {
		const result = await call(appRouter.tryout.ranking, { id: publishedTryoutId, limit: 20 }, makeOptions(userIds[2]!));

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
		const topUser = await call(appRouter.tryout.ranking, { id: publishedTryoutId, limit: 1 }, makeOptions(userIds[1]!));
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
		const pageCursors: Array<{ start: string | null; end: string | null }> = [];

		let after: string | undefined;
		for (let step = 0; step < 5; step++) {
			const page = await call(
				appRouter.tryout.ranking,
				{ id: publishedTryoutId, limit: 2, ...(after ? { after } : {}) },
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
		expect(backFromLastToNull.items.map((item) => item.userId)).toEqual([expectedUserOrder[3]!, expectedUserOrder[4]!]);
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

		await expect(call(appRouter.tryout.ranking, { id: draftTryoutId }, makeOptions(userIds[0]!))).rejects.toMatchObject(
			{
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			},
		);

		await expect(call(appRouter.tryout.ranking, { id: 2147483647 }, makeOptions(userIds[0]!))).rejects.toMatchObject({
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
				{ id: publishedTryoutId, limit: 2, ...(after ? { after } : {}) },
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
