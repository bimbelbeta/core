import { describe, expect, setSystemTime, spyOn, test } from "bun:test";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import { createDateIdCursor, createRankingCursor } from "@/lib/pagination/cursor";
import { makeAttemptRow, makeSubtest, makeSubtestAttempt, makeTryout, makeUser } from "@/test-fixtures";
import type { SubtestQuestionRow, TimelinePhase, TryoutScoreResult } from "./domain";
import type {
	AccessCodeInsert,
	AccessCodeRow,
	AccessCodeSummary,
	AccessCodeView,
	ActiveAttemptRow,
	ActiveSessionAttempt,
	AnswerFields,
	AttemptInsert,
	AttemptRow,
	AttemptWithSubtestAttempts,
	ExportSubtestScoreRow,
	FeaturedTryoutRow,
	HistoryRow,
	MemberListQuery,
	MemberTryoutListItem,
	RankingListQuery,
	RankingRow,
	ResultRow,
	ReviewAttemptRow,
	ScoringAnswerRow,
	SubmissionAttempt,
	SubtestAttemptInsert,
	SubtestAttemptRow,
	SubtestInsert,
	SubtestQuestionInsert,
	SubtestRow,
	SubtestScoringInput,
	SubtestStartAttempt,
	TryoutChanges,
	TryoutInsert,
	TryoutPreviewRow,
	TryoutRepository,
	TryoutRow,
	TryoutSubtestQuestionRow,
	TryoutTransaction,
	TryoutWithSubtests,
	UserFinishedAttemptSummary,
	UserRankingRow,
} from "./repository";
import { type CreateTryoutInput, createTryoutService, type TryoutServiceDependencies } from "./service";

function notStubbed(method: string): never {
	throw new Error(`tryoutRepository.${method} is not stubbed`);
}

function createFakeTryoutRepository(overrides: Partial<TryoutRepository> = {}): TryoutRepository {
	return {
		getTryoutById: async () => notStubbed("getTryoutById"),
		getPublishedTryoutWithSubtestsById: async () => notStubbed("getPublishedTryoutWithSubtestsById"),
		getPublishedTryoutPreviewById: async () => notStubbed("getPublishedTryoutPreviewById"),
		getTryoutsForMember: async () => notStubbed("getTryoutsForMember"),
		getActiveAttemptsByUserId: async () => notStubbed("getActiveAttemptsByUserId"),
		getFeaturedTryoutByUserId: async () => notStubbed("getFeaturedTryoutByUserId"),
		getAttemptHistoryByUserId: async () => notStubbed("getAttemptHistoryByUserId"),
		getFinishedAttemptResultByIdAndUserId: async () => notStubbed("getFinishedAttemptResultByIdAndUserId"),
		getFinishedAttemptsByTryoutIdAndUserId: async () => notStubbed("getFinishedAttemptsByTryoutIdAndUserId"),
		getAttemptForReviewByIdAndUserId: async () => notStubbed("getAttemptForReviewByIdAndUserId"),
		getSubtestNameById: async () => notStubbed("getSubtestNameById"),
		getActiveSubtestQuestionsBySubtestIdAndAttemptId: async () =>
			notStubbed("getActiveSubtestQuestionsBySubtestIdAndAttemptId"),
		getReviewSubtestQuestionsBySubtestIdAndAttemptId: async () =>
			notStubbed("getReviewSubtestQuestionsBySubtestIdAndAttemptId"),
		lockAttemptByIdForUpdate: async () => notStubbed("lockAttemptByIdForUpdate"),
		lockAttemptByTryoutIdAndUserIdForUpdate: async () => notStubbed("lockAttemptByTryoutIdAndUserIdForUpdate"),
		getAttemptByTryoutIdAndUserId: async () => notStubbed("getAttemptByTryoutIdAndUserId"),
		getAttemptWithSubtestAttemptsByTryoutIdAndUserId: async () =>
			notStubbed("getAttemptWithSubtestAttemptsByTryoutIdAndUserId"),
		getOngoingAttemptByTryoutIdAndUserId: async () => notStubbed("getOngoingAttemptByTryoutIdAndUserId"),
		isQuestionInSubtest: async () => notStubbed("isQuestionInSubtest"),
		getAttemptForSubmissionByTryoutIdAndUserId: async () => notStubbed("getAttemptForSubmissionByTryoutIdAndUserId"),
		getAttemptForSubmissionById: async () => notStubbed("getAttemptForSubmissionById"),
		getAttemptForSubtestStartByTryoutIdAndUserId: async () =>
			notStubbed("getAttemptForSubtestStartByTryoutIdAndUserId"),
		createAttempt: async () => notStubbed("createAttempt"),
		createSubtestAttempt: async () => notStubbed("createSubtestAttempt"),
		createSubtestAttempts: async () => notStubbed("createSubtestAttempts"),
		updateAttemptBreakAndDeadline: async () => notStubbed("updateAttemptBreakAndDeadline"),
		upsertAnswer: async () => notStubbed("upsertAnswer"),
		toggleAnswerDoubtful: async () => notStubbed("toggleAnswerDoubtful"),
		getExpiredOngoingAttemptIds: async () => notStubbed("getExpiredOngoingAttemptIds"),
		finishSubtestAttempt: async () => notStubbed("finishSubtestAttempt"),
		finishAttempt: async () => notStubbed("finishAttempt"),
		getRankingsByTryoutId: async () => notStubbed("getRankingsByTryoutId"),
		getRankingByTryoutIdAndUserId: async () => notStubbed("getRankingByTryoutIdAndUserId"),
		getSubtestsByTryoutId: async () => notStubbed("getSubtestsByTryoutId"),
		getTryoutIdById: async () => notStubbed("getTryoutIdById"),
		createTryout: async () => notStubbed("createTryout"),
		getTryoutsForAdmin: async () => notStubbed("getTryoutsForAdmin"),
		countTryoutsForAdmin: async () => notStubbed("countTryoutsForAdmin"),
		updateTryout: async () => notStubbed("updateTryout"),
		deleteTryout: async () => notStubbed("deleteTryout"),
		getAttemptsWithUsersByTryoutId: async () => notStubbed("getAttemptsWithUsersByTryoutId"),
		getSubtestAttemptScoresByAttemptIds: async () => notStubbed("getSubtestAttemptScoresByAttemptIds"),
		getAttemptRanksByTryoutId: async () => notStubbed("getAttemptRanksByTryoutId"),
		getExportAttemptsByTryoutId: async () => notStubbed("getExportAttemptsByTryoutId"),
		getSubtestById: async () => notStubbed("getSubtestById"),
		getMaxSubtestOrderByTryoutId: async () => notStubbed("getMaxSubtestOrderByTryoutId"),
		createSubtest: async () => notStubbed("createSubtest"),
		updateSubtest: async () => notStubbed("updateSubtest"),
		deleteSubtest: async () => notStubbed("deleteSubtest"),
		getRecentTryoutsWithCounts: async () => notStubbed("getRecentTryoutsWithCounts"),
		getSubtestAttemptScoreInputsByAttemptId: async () => notStubbed("getSubtestAttemptScoreInputsByAttemptId"),
		getSubtestScoringInputsByTryoutIds: async () => notStubbed("getSubtestScoringInputsByTryoutIds"),
		getAnswersWithSelectedChoiceByAttemptId: async () => notStubbed("getAnswersWithSelectedChoiceByAttemptId"),
		getSubtestQuestionsForScoringBySubtestIds: async () => notStubbed("getSubtestQuestionsForScoringBySubtestIds"),
		getChoiceCorrectnessByQuestionIds: async () => notStubbed("getChoiceCorrectnessByQuestionIds"),
		updateAttemptScores: async () => notStubbed("updateAttemptScores"),
		getExportSubtestScoresByAttemptIds: async () => notStubbed("getExportSubtestScoresByAttemptIds"),
		getAffectedTryoutIdsByQuestionId: async () => notStubbed("getAffectedTryoutIdsByQuestionId"),
		getAffectedTryoutIdsByChoiceId: async () => notStubbed("getAffectedTryoutIdsByChoiceId"),
		getTryoutIdBySubtestId: async () => notStubbed("getTryoutIdBySubtestId"),
		recalculateTryoutScores: async () => notStubbed("recalculateTryoutScores"),
		getAccessCodeByTryoutIdAndCodeHash: async () => notStubbed("getAccessCodeByTryoutIdAndCodeHash"),
		getAccessCodesByTryoutId: async () => notStubbed("getAccessCodesByTryoutId"),
		createAccessCode: async () => notStubbed("createAccessCode"),
		updateAccessCodeStatus: async () => notStubbed("updateAccessCodeStatus"),
		getSubtestQuestionsBySubtestId: async () => notStubbed("getSubtestQuestionsBySubtestId"),
		getSubtestQuestionBySubtestIdAndQuestionId: async () => notStubbed("getSubtestQuestionBySubtestIdAndQuestionId"),
		getSubtestQuestionIdsBySubtestId: async () => notStubbed("getSubtestQuestionIdsBySubtestId"),
		getMaxSubtestQuestionOrderBySubtestId: async () => notStubbed("getMaxSubtestQuestionOrderBySubtestId"),
		createSubtestQuestions: async () => notStubbed("createSubtestQuestions"),
		updateSubtestQuestionOrder: async () => notStubbed("updateSubtestQuestionOrder"),
		deleteSubtestQuestions: async () => notStubbed("deleteSubtestQuestions"),
		...overrides,
	};
}

function makeTestTransaction(
	tryoutRepository: TryoutRepository,
	creditRepository: TryoutTransaction["creditRepository"] = {
		deductCreditForTryoutAttempt: async () => ({ balanceAfter: 0 }),
	},
): NonNullable<TryoutServiceDependencies["withTransaction"]> {
	return (fn) => fn({ tryoutRepository, creditRepository });
}

describe("admin", () => {
	const subtestQuestionRow: TryoutSubtestQuestionRow = {
		subtestId: 10,
		questionId: 5,
		order: 1,
		createdAt: null,
		updatedAt: null,
	};
	const tryoutRow: TryoutRow = {
		id: 1,
		title: "Tryout",
		description: null,
		passingGrade: 600,
		category: "utbk",
		status: "draft",
		startsAt: null,
		endsAt: null,
		createdAt: null,
		updatedAt: null,
	};
	const subtestRow: SubtestRow = {
		id: 10,
		tryoutId: 1,
		name: "Subtest",
		description: null,
		duration: 0,
		questionOrder: "sequential",
		order: 1,
		scoringMap: null,
	};
	const accessCodeRow: AccessCodeRow = {
		id: 7,
		tryoutId: 1,
		codeHash: "hash",
		codePreview: "PREVIEW",
		label: null,
		isActive: true,
		expiresAt: null,
		maxUses: null,
		usedCount: 0,
		createdAt: null,
		updatedAt: null,
	};

	type RecordedWrites = {
		insertedTryouts: TryoutInsert[];
		updatedTryouts: Array<{ id: number; changes: TryoutChanges }>;
		deletedTryouts: number[];
		insertedAccessCodes: AccessCodeInsert[];
		insertedSubtests: SubtestInsert[];
		updatedSubtests: Array<{ id: number; changes: Record<string, unknown> }>;
		deletedSubtests: number[];
		insertedSubtestQuestionBatches: SubtestQuestionInsert[][];
		deletedSubtestQuestions: Array<{ subtestId: number; questionIds: number[] }>;
		updatedQuestionOrders: Array<{ questionId: number; order: number }>;
	};

	type AdminRows = {
		tryout?: TryoutRow | undefined;
		tryoutExists?: { id: number };
		attemptRowSubtests?: SubtestRow[];
		subtest?: SubtestRow | undefined;
		getMaxSubtestOrderByTryoutId?: number | null;
		getMaxSubtestQuestionOrderBySubtestId?: number | null;
		subtestQuestion?: Pick<TryoutSubtestQuestionRow, "subtestId" | "questionId"> | undefined;
		subtestQuestionIds?: Array<{ questionId: number }>;
		accessCode?: AccessCodeSummary | undefined;
		accessCodes?: AccessCodeView[];
		updatedSubtestQuestionOrders?: TryoutSubtestQuestionRow[];
		removedSubtestQuestions?: TryoutSubtestQuestionRow[];
		writes: RecordedWrites;
	};

	function makeRepository(rows: AdminRows, overrides: Partial<TryoutRepository> = {}): TryoutRepository {
		return createFakeTryoutRepository({
			createTryout: async (values: TryoutInsert) => {
				rows.writes.insertedTryouts.push(values);
				return { ...tryoutRow, ...values, id: 42 };
			},
			getTryoutsForAdmin: async () => [{ ...tryoutRow, subtestCount: 0, attemptCount: 0 }],
			countTryoutsForAdmin: async () => 1,
			getTryoutById: async () => rows.tryout,
			getSubtestsByTryoutId: async () =>
				rows.attemptRowSubtests?.map((row) => ({ ...row, questionCount: 0 })) ?? [{ ...subtestRow, questionCount: 0 }],
			updateTryout: async (id: number, changes: Record<string, unknown>) => {
				rows.writes.updatedTryouts.push({ id, changes });
				return rows.tryout ? { ...tryoutRow, id } : undefined;
			},
			deleteTryout: async (id: number) => {
				rows.writes.deletedTryouts.push(id);
				return rows.tryout ? { ...tryoutRow, id } : undefined;
			},
			getTryoutIdById: async () =>
				rows.tryoutExists !== undefined ? rows.tryoutExists : rows.tryout ? { id: 1 } : undefined,
			getAccessCodeByTryoutIdAndCodeHash: async () => rows.accessCode,
			getAccessCodesByTryoutId: async () => rows.accessCodes ?? [],
			createAccessCode: async (values: AccessCodeInsert) => {
				rows.writes.insertedAccessCodes.push(values);
				return { ...accessCodeRow, ...values };
			},
			updateAccessCodeStatus: async () => (rows.tryout ? { id: 7, isActive: false } : undefined),
			getAttemptsWithUsersByTryoutId: async () => [],
			getSubtestAttemptScoresByAttemptIds: async () => [],
			getAttemptRanksByTryoutId: async () => [],
			getExportAttemptsByTryoutId: async () => [],
			getExportSubtestScoresByAttemptIds: async () => [],
			getSubtestById: async () => rows.subtest,
			getMaxSubtestOrderByTryoutId: async () => rows.getMaxSubtestOrderByTryoutId ?? null,
			createSubtest: async (values: SubtestInsert) => {
				rows.writes.insertedSubtests.push(values);
				return { ...subtestRow, ...values, id: 11 };
			},
			updateSubtest: async (id: number, changes: Record<string, unknown>) => {
				rows.writes.updatedSubtests.push({ id, changes });
				return rows.subtest ? { ...subtestRow, id } : undefined;
			},
			deleteSubtest: async (id: number) => {
				rows.writes.deletedSubtests.push(id);
				return rows.subtest ? { ...subtestRow, id } : undefined;
			},
			getSubtestQuestionsBySubtestId: async () => [
				{
					id: 5,
					order: 1,
					question: { id: 5, type: "multiple_choice" as const, content: "Soal", contentJson: null },
				},
			],
			getSubtestQuestionBySubtestIdAndQuestionId: async () => rows.subtestQuestion,
			getSubtestQuestionIdsBySubtestId: async () => rows.subtestQuestionIds ?? [],
			getMaxSubtestQuestionOrderBySubtestId: async () => rows.getMaxSubtestQuestionOrderBySubtestId ?? null,
			createSubtestQuestions: async (values: SubtestQuestionInsert[]) => {
				rows.writes.insertedSubtestQuestionBatches.push(values);
			},
			updateSubtestQuestionOrder: async (questionId: number, order: number) => {
				rows.writes.updatedQuestionOrders.push({ questionId, order });
				return rows.updatedSubtestQuestionOrders ?? [];
			},
			deleteSubtestQuestions: async (subtestId: number, questionIds: number[]) => {
				rows.writes.deletedSubtestQuestions.push({ subtestId, questionIds });
				return rows.removedSubtestQuestions ?? [];
			},
			getTryoutIdBySubtestId: async () => undefined,
			recalculateTryoutScores: async () => {},
			...overrides,
		});
	}

	function makeService(rows: AdminRows, overrides: Partial<TryoutRepository> = {}) {
		const tryoutRepository = makeRepository(rows, overrides);
		return {
			service: createTryoutService({ tryoutRepository, withTransaction: makeTestTransaction(tryoutRepository) }),
			rows,
		};
	}

	function baseRows(overrides: Partial<AdminRows> = {}): AdminRows {
		return {
			tryout: tryoutRow,
			writes: {
				insertedTryouts: [],
				updatedTryouts: [],
				deletedTryouts: [],
				insertedAccessCodes: [],
				insertedSubtests: [],
				updatedSubtests: [],
				deletedSubtests: [],
				insertedSubtestQuestionBatches: [],
				deletedSubtestQuestions: [],
				updatedQuestionOrders: [],
			},
			...overrides,
		};
	}

	const createInput: CreateTryoutInput = {
		title: "Tryout Baru",
		category: "utbk",
	};

	describe("admin tryout service", () => {
		test("creates a tryout and reports the new id", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			const created = await service.createTryout(createInput);
			expect(created).toEqual({ message: "Tryout berhasil dibuat", id: 42 });
			expect(rows.writes.insertedTryouts).toEqual([
				{
					title: "Tryout Baru",
					description: null,
					category: "utbk",
					status: "draft",
					startsAt: null,
					endsAt: null,
				},
			]);
		});

		test("creates a tryout with a window and explicit status", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			await service.createTryout({
				...createInput,
				status: "published",
				startsAt: "2025-06-01T00:00:00.000Z",
				endsAt: "2025-06-02T00:00:00.000Z",
				description: "Deskripsi",
			});
			const [write] = rows.writes.insertedTryouts;
			if (!write) throw new Error("expected a tryout insert");
			expect(write).toMatchObject({
				status: "published",
				description: "Deskripsi",
				startsAt: new Date("2025-06-01T00:00:00.000Z"),
				endsAt: new Date("2025-06-02T00:00:00.000Z"),
			});
		});

		test("reports a failed create as an internal error", async () => {
			const { service } = makeService(baseRows(), { createTryout: async () => undefined });
			await expect(service.createTryout(createInput)).rejects.toMatchObject({
				code: "INTERNAL_SERVER_ERROR",
				message: "Gagal membuat tryout",
			});
		});

		test("finds a tryout with its subtests", async () => {
			const { service } = makeService(baseRows());
			const found = await service.getTryoutForAdmin({ id: 1 });
			expect(found.tryout).toEqual(tryoutRow);
			expect(found.subtests).toEqual([{ ...subtestRow, questionCount: 0 }]);
		});

		test("still reports a bad tryout id as NOT_FOUND on the admin surface", async () => {
			const { service } = makeService(baseRows({ tryout: undefined }));
			await expect(service.getTryoutForAdmin({ id: 99 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			await expect(service.updateTryout({ id: 99, title: "X" })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			await expect(service.removeTryout({ id: 99 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
		});

		test("updates a tryout with only the provided fields", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			const updated = await service.updateTryout({ id: 1, title: "Baru", startsAt: "2025-06-01T00:00:00.000Z" });
			expect(updated).toEqual({ message: "Tryout berhasil diperbarui" });
			const [write] = rows.writes.updatedTryouts;
			if (!write) throw new Error("expected a tryout update");
			expect(write).toMatchObject({ id: 1, changes: { title: "Baru" } });
			expect(write.changes.startsAt).toEqual(new Date("2025-06-01T00:00:00.000Z"));
			expect(write.changes.updatedAt).toBeInstanceOf(Date);
			expect(write.changes.description).toBeUndefined();
		});

		test("removes a tryout", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			await expect(service.removeTryout({ id: 1 })).resolves.toEqual({ message: "Tryout berhasil dihapus" });
			expect(rows.writes.deletedTryouts).toEqual([1]);
		});

		test("rejects an access code on a missing tryout or an invalid quota", async () => {
			const { service } = makeService(baseRows({ tryout: undefined }));
			await expect(service.createAccessCode({ id: 99, maxUses: 1 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			const rows = baseRows();
			const withTryout = makeService(rows);
			await expect(withTryout.service.createAccessCode({ id: 1, maxUses: 0 })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Maksimal penggunaan harus lebih dari 0",
			});
		});

		test("rejects a duplicate access code before writing", async () => {
			const rows = baseRows({
				accessCode: { id: 7, isActive: true, expiresAt: null, maxUses: null, usedCount: 0 },
			});
			const { service } = makeService(rows);
			await expect(service.createAccessCode({ id: 1, code: "duplikat", maxUses: 2 })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Kode akses sudah ada untuk tryout ini",
			});
			expect(rows.writes.insertedAccessCodes).toEqual([]);
		});

		test("reports a failed insert as a server error, not as a duplicate code", async () => {
			const rows = baseRows();
			rows.writes.insertedAccessCodes = [];
			const { service } = makeService(rows, {
				createAccessCode: async () => undefined,
			});
			await expect(service.createAccessCode({ id: 1, code: "baru", maxUses: 2 })).rejects.toMatchObject({
				code: "INTERNAL_SERVER_ERROR",
				message: "Gagal membuat kode akses",
			});
		});

		test("creates an access code with a generated code and returns the plain code", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			const created = await service.createAccessCode({ id: 1, label: " Kelas A ", maxUses: 5 });
			expect(created.code).toMatch(/^[A-Z0-9_-]{8}$/);
			expect(rows.writes.insertedAccessCodes[0]).toMatchObject({
				tryoutId: 1,
				label: "Kelas A",
				maxUses: 5,
				codePreview: created.code,
				codeHash: expect.any(String),
			});
		});

		test("uppercases and trims a provided access code", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			const created = await service.createAccessCode({ id: 1, code: " rumah  " });
			expect(created.code).toBe("RUMAH");
		});

		test("updates an access code status and rejects a bad one", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			await expect(service.updateAccessCodeStatus({ id: 1, accessCodeId: 7, isActive: false })).resolves.toEqual({
				id: 7,
				isActive: false,
			});
			const missing = makeService(baseRows({ tryout: undefined }));
			await expect(
				missing.service.updateAccessCodeStatus({ id: 1, accessCodeId: 7, isActive: false }),
			).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Kode akses tidak ditemukan",
			});
		});
	});

	describe("admin subtest service", () => {
		test("finds, updates, and removes subtests with the stored messages", async () => {
			const rows = baseRows({ subtest: subtestRow });
			const { service } = makeService(rows);
			expect(await service.getSubtest({ id: 10 })).toEqual(subtestRow);
			await expect(service.updateSubtest({ id: 10, name: "Baru", scoringMap: null })).resolves.toEqual({
				message: "Subtest berhasil diperbarui",
			});
			expect(rows.writes.updatedSubtests[0]).toMatchObject({ id: 10 });
			await expect(service.removeSubtest({ id: 10 })).resolves.toEqual({ message: "Subtest berhasil dihapus" });
			expect(rows.writes.deletedSubtests).toEqual([10]);
		});

		test("still reports a bad subtest id as NOT_FOUND", async () => {
			const { service } = makeService(baseRows({ subtest: undefined }));
			await expect(service.getSubtest({ id: 99 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Subtest tidak ditemukan",
			});
			await expect(service.updateSubtest({ id: 99, name: "X" })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Subtest tidak ditemukan",
			});
			await expect(service.removeSubtest({ id: 99 })).rejects.toBeInstanceOf(DomainError);
		});

		test("creates a subtest after its tryout, appending order defaults", async () => {
			const rows = baseRows({ getMaxSubtestOrderByTryoutId: 3 });
			const { service } = makeService(rows);
			const created = await service.createSubtest({ tryoutId: 1, name: "Subtes Baru" });
			expect(created).toEqual({ message: "Subtest berhasil dibuat", id: 11 });
			expect(rows.writes.insertedSubtests[0]).toEqual({
				tryoutId: 1,
				name: "Subtes Baru",
				description: null,
				duration: 0,
				questionOrder: "sequential",
				order: 4,
			});
		});

		test("rejects a subtest create on a missing tryout", async () => {
			const { service } = makeService(baseRows({ tryout: undefined }));
			await expect(service.createSubtest({ tryoutId: 99, name: "X" })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
		});
	});

	describe("admin subtest question service", () => {
		test("lists the subtest questions with tiptap content", async () => {
			const { service } = makeService(baseRows());
			const listed = await service.getSubtestQuestions({ subtestId: 10 });
			expect(listed.questions).toEqual([
				{
					id: 5,
					order: 1,
					question: {
						id: 5,
						type: "multiple_choice",
						content: {
							type: "doc",
							content: [{ type: "paragraph", content: [{ type: "text", text: "Soal" }] }],
						},
						contentJson: null,
					},
				},
			]);
		});

		test("rejects adding a question that is already in the subtest", async () => {
			const rows = baseRows({ subtestQuestion: { subtestId: 10, questionId: 5 } });
			const { service } = makeService(rows);
			await expect(service.addQuestionToSubtest({ subtestId: 10, questionId: 5 })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Question sudah ada di subtest ini",
			});
			expect(rows.writes.insertedSubtestQuestionBatches).toEqual([]);
		});

		test("appends a question after the current maximum order", async () => {
			const rows = baseRows({ getMaxSubtestQuestionOrderBySubtestId: 4 });
			const { service } = makeService(rows);
			await expect(service.addQuestionToSubtest({ subtestId: 10, questionId: 5 })).resolves.toEqual({
				message: "Question berhasil ditambahkan ke subtest",
			});
			expect(rows.writes.insertedSubtestQuestionBatches).toEqual([[{ subtestId: 10, questionId: 5, order: 5 }]]);
		});

		test("honours an explicit order when adding a question", async () => {
			const rows = baseRows();
			const { service } = makeService(rows);
			await service.addQuestionToSubtest({ subtestId: 10, questionId: 5, order: 12 });
			expect(rows.writes.insertedSubtestQuestionBatches).toEqual([[{ subtestId: 10, questionId: 5, order: 12 }]]);
		});

		test("bulk add skips existing questions and orders the new ones", async () => {
			const rows = baseRows({ subtestQuestionIds: [{ questionId: 2 }], getMaxSubtestQuestionOrderBySubtestId: 2 });
			const { service } = makeService(rows);
			const added = await service.bulkAddQuestionsToSubtest({ subtestId: 10, questionIds: [1, 2, 3] });
			expect(added).toEqual({ message: "Questions berhasil ditambahkan ke subtest", addedCount: 2 });
			expect(rows.writes.insertedSubtestQuestionBatches).toEqual([
				[
					{ subtestId: 10, questionId: 1, order: 3 },
					{ subtestId: 10, questionId: 3, order: 4 },
				],
			]);
		});

		test("bulk add rejects an empty list and a fully duplicated list", async () => {
			const rows = baseRows({ subtestQuestionIds: [{ questionId: 1 }] });
			const { service } = makeService(rows);
			await expect(service.bulkAddQuestionsToSubtest({ subtestId: 10, questionIds: [] })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Question IDs tidak boleh kosong",
			});
			await expect(service.bulkAddQuestionsToSubtest({ subtestId: 10, questionIds: [1] })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Semua question sudah ada di subtest ini",
			});
			expect(rows.writes.insertedSubtestQuestionBatches).toEqual([]);
		});

		test("bulk remove reports the removed count", async () => {
			const rows = baseRows({ removedSubtestQuestions: [subtestQuestionRow, subtestQuestionRow] });
			const { service } = makeService(rows);
			const removed = await service.bulkRemoveQuestionsFromSubtest({ subtestId: 10, questionIds: [1, 2] });
			expect(removed).toEqual({ message: "Questions berhasil dihapus dari subtest", removedCount: 2 });
			expect(rows.writes.deletedSubtestQuestions).toEqual([{ subtestId: 10, questionIds: [1, 2] }]);
		});

		test("rejects an empty bulk remove list", async () => {
			const { service } = makeService(baseRows());
			await expect(service.bulkRemoveQuestionsFromSubtest({ subtestId: 10, questionIds: [] })).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Question IDs tidak boleh kosong",
			});
		});

		test("updates a question order and rejects a missing one", async () => {
			const rows = baseRows({ updatedSubtestQuestionOrders: [subtestQuestionRow] });
			const { service } = makeService(rows);
			await expect(service.updateSubtestQuestionOrder({ id: 5, order: 3 })).resolves.toEqual({
				message: "Urutan question berhasil diperbarui",
			});
			expect(rows.writes.updatedQuestionOrders).toEqual([{ questionId: 5, order: 3 }]);

			const missing = makeService(baseRows({ updatedSubtestQuestionOrders: [] }));
			await expect(missing.service.updateSubtestQuestionOrder({ id: 5, order: 3 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Question di subtest tidak ditemukan",
			});
		});

		test("removes a question from a subtest and rejects a missing one", async () => {
			const rows = baseRows({ removedSubtestQuestions: [subtestQuestionRow] });
			const { service } = makeService(rows);
			await expect(service.removeQuestionFromSubtest({ subtestId: 10, questionId: 5 })).resolves.toEqual({
				message: "Question berhasil dihapus dari subtest",
			});
			const missing = makeService(baseRows({ removedSubtestQuestions: [] }));
			await expect(missing.service.removeQuestionFromSubtest({ subtestId: 10, questionId: 5 })).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Question di subtest tidak ditemukan",
			});
		});
	});

	describe("tryout admin score recalculation triggers", () => {
		test("recalculates only when category switches across TKA and UTBK", async () => {
			const recalculated: number[][] = [];
			const scoringOverrides: Partial<TryoutRepository> = {
				getTryoutIdBySubtestId: async () => 1,
				recalculateTryoutScores: async (ids: number[]) => {
					recalculated.push(ids);
				},
			};
			const { service: utbkService } = makeService(
				baseRows({ tryout: { ...tryoutRow, category: "utbk" } }),
				scoringOverrides,
			);
			await utbkService.updateTryout({ id: 1, title: "Renamed" });
			await utbkService.updateTryout({ id: 1, category: "utbk" });
			expect(recalculated).toEqual([]);

			await utbkService.updateTryout({ id: 1, category: "sma" });
			expect(recalculated).toEqual([[1]]);

			const { service: tkaService } = makeService(
				baseRows({ tryout: { ...tryoutRow, category: "sd" } }),
				scoringOverrides,
			);
			await tkaService.updateTryout({ id: 1, category: "smp" });
			expect(recalculated).toEqual([[1]]);

			await tkaService.updateTryout({ id: 1, category: "utbk" });
			expect(recalculated).toEqual([[1], [1]]);
		});

		test("updateSubtest recalculates only when scoringMap changes on UTBK tryout", async () => {
			const recalculated: number[][] = [];
			const scoringOverrides: Partial<TryoutRepository> = {
				getTryoutIdBySubtestId: async () => 1,
				recalculateTryoutScores: async (ids: number[]) => {
					recalculated.push(ids);
				},
			};
			const { service: utbkService } = makeService(
				baseRows({
					tryout: { ...tryoutRow, category: "utbk" },
					subtest: { ...subtestRow, scoringMap: { "1": 500 } },
				}),
				scoringOverrides,
			);
			await utbkService.updateSubtest({ id: 10, name: "Renamed" });
			await utbkService.updateSubtest({ id: 10, scoringMap: { "1": 500 } });
			expect(recalculated).toEqual([]);

			await utbkService.updateSubtest({ id: 10, scoringMap: { "1": 750 } });
			expect(recalculated).toEqual([[1]]);

			const { service: tkaService } = makeService(
				baseRows({
					tryout: { ...tryoutRow, category: "sma" },
					subtest: { ...subtestRow, scoringMap: { "1": 500 } },
				}),
				scoringOverrides,
			);
			await tkaService.updateSubtest({ id: 10, scoringMap: { "1": 750 } });
			expect(recalculated).toEqual([[1]]);
		});

		test("triggers recalculation on removeSubtest and subtest question membership mutations", async () => {
			const recalculated: number[][] = [];
			const { service } = makeService(
				baseRows({
					subtest: subtestRow,
					subtestQuestion: undefined,
					subtestQuestionIds: [],
					removedSubtestQuestions: [subtestQuestionRow],
				}),
				{
					getTryoutIdBySubtestId: async () => 1,
					recalculateTryoutScores: async (ids: number[]) => {
						recalculated.push(ids);
					},
				},
			);

			await service.addQuestionToSubtest({ subtestId: 10, questionId: 5 });
			await service.bulkAddQuestionsToSubtest({ subtestId: 10, questionIds: [6, 7] });
			await service.removeQuestionFromSubtest({ subtestId: 10, questionId: 5 });
			await service.bulkRemoveQuestionsFromSubtest({ subtestId: 10, questionIds: [6] });
			await service.removeSubtest({ id: 10 });

			expect(recalculated).toEqual([[1], [1], [1], [1], [1]]);
		});
	});

	describe("admin attempts list", () => {
		test("attaches global official ranks to eligible attempts and leaves ineligible attempts null", async () => {
			const now = new Date("2025-06-15T10:00:00.000Z");
			const rankCalls: Array<{ tryoutId: number; attemptIds: number[] }> = [];
			const baseAttempt = {
				userId: "user-1",
				tryoutId: 1,
				startedAt: now,
				deadline: now,
				completedAt: now,
				breakEndsAt: null,
				submittedImageUrl: null,
				usedCredit: false,
				usedAccessCode: false,
				accessCodeId: null,
			};
			const baseUser = {
				id: "user-1",
				name: "User",
				email: "user@example.com",
				image: null,
				createdAt: now,
			};
			const { service } = makeService(baseRows(), {
				getAttemptsWithUsersByTryoutId: async () => [
					{
						attempt: { ...baseAttempt, id: 101, attemptNumber: 1, status: "finished", score: 800, isRevoked: false },
						user: baseUser,
					},
					{
						attempt: { ...baseAttempt, id: 102, attemptNumber: 2, status: "finished", score: 950, isRevoked: false },
						user: baseUser,
					},
				],
				getSubtestAttemptScoresByAttemptIds: async () => [{ tryoutAttemptId: 101, subtestId: 10, score: 800 }],
				getAttemptRanksByTryoutId: async (tryoutId, attemptIds) => {
					rankCalls.push({ tryoutId, attemptIds });
					return [{ attemptId: 101, rank: 3 }];
				},
			});

			const result = await service.getAttempts({ id: 1, limit: 10 });

			expect(rankCalls).toEqual([{ tryoutId: 1, attemptIds: [101, 102] }]);
			expect(result.items.map((item) => ({ id: item.attempt.id, rank: item.attempt.rank }))).toEqual([
				{ id: 101, rank: 3 },
				{ id: 102, rank: null },
			]);
			expect(result.items[0]?.subtestAttempts).toEqual([{ subtestId: 10, score: 800 }]);
		});

		test("skips rank lookup when page has no attempts", async () => {
			let rankCalled = false;
			const { service } = makeService(baseRows(), {
				getAttemptsWithUsersByTryoutId: async () => [],
				getAttemptRanksByTryoutId: async () => {
					rankCalled = true;
					return [];
				},
			});

			const result = await service.getAttempts({ id: 1, limit: 10 });

			expect(rankCalled).toBe(false);
			expect(result.items).toEqual([]);
		});
	});
});

describe("read", () => {
	const caller = makeUser();
	const subtests = [
		makeSubtest({ id: 10, name: "First", order: 1 }),
		makeSubtest({ id: 11, name: "Second", order: 2 }),
	];
	const tryout: TryoutWithSubtests = { ...makeTryout(), subtests };
	const subtestAttemptFinished = makeSubtestAttempt({
		subtestId: 10,
		completedAt: new Date(),
		status: "finished",
		score: 800,
	});
	const subtestAttemptOngoing = makeSubtestAttempt({ id: 6, subtestId: 11 });
	const attempt: AttemptWithSubtestAttempts = {
		...makeAttemptRow({ usedCredit: true }),
		subtestAttempts: [subtestAttemptFinished],
	};
	const questionRows = [
		{
			questionId: 21,
			questionContent: "Berapa hasil 1 + 1?",
			questionContentJson: null,
			questionType: "multiple_choice" as const,
			essayCorrectAnswer: null,
			discussion: "Pembahasan",
			discussionJson: null,
			choiceId: 31,
			choiceContent: "2",
			choiceCode: "A",
			isCorrectChoice: true,
			userSelectedChoiceId: 31,
			userSelectedChoiceIds: null,
			userEssayAnswer: null,
			userIsDoubtful: false,
		},
	];

	type ReadRepositoryOverrides = {
		tryoutById?: TryoutRow | undefined;
		tryouts?: Array<TryoutWithSubtests | undefined>;
		tryout?: TryoutWithSubtests | undefined;
		preview?: TryoutPreviewRow | undefined;
		rawAttempt?: AttemptRow | undefined;
		attempts?: Array<AttemptWithSubtestAttempts | undefined>;
		attempt?: AttemptWithSubtestAttempts | undefined;
		activeAttempts?: ActiveAttemptRow[];
		featured?: FeaturedTryoutRow | undefined;
		history?: HistoryRow[];
		scoringInputs?: SubtestScoringInput[];
		exportSubtestScores?: ExportSubtestScoreRow[];
		userFinishedAttempts?: UserFinishedAttemptSummary[];
		result?: ResultRow | undefined;
		reviewAttempt?: ReviewAttemptRow | undefined;
		subtestName?: { name: string } | undefined;
		rows?: SubtestQuestionRow[][];
		subtestQuestionRows?: SubtestQuestionRow[][];
		rankingRows?: RankingRow[];
		rankingQueries?: RankingListQuery[];
		userRanking?: UserRankingRow | undefined;
		reconciled?: Array<{ tryoutId: number; userId: string }>;
		reconcileResult?: { attempt: AttemptWithSubtestAttempts | undefined; phase: TimelinePhase };
	};

	function makeRepository(overrides: ReadRepositoryOverrides): TryoutRepository {
		const pendingTryouts = overrides.tryouts ? [...overrides.tryouts] : [];
		const pendingAttempts = overrides.attempts ? [...overrides.attempts] : [];
		const pendingRows = overrides.subtestQuestionRows ? [...overrides.subtestQuestionRows] : [];
		return createFakeTryoutRepository({
			getTryoutById: async () => overrides.tryoutById,
			getPublishedTryoutWithSubtestsById: async () =>
				pendingTryouts.length > 0 ? pendingTryouts.shift() : overrides.tryout,
			getPublishedTryoutPreviewById: async () => overrides.preview,
			getAttemptByTryoutIdAndUserId: async () => overrides.rawAttempt,
			getAttemptWithSubtestAttemptsByTryoutIdAndUserId: async () =>
				pendingAttempts.length > 0 ? pendingAttempts.shift() : overrides.attempt,
			getTryoutsForMember: async (): Promise<MemberTryoutListItem[]> => [],
			getActiveAttemptsByUserId: async (): Promise<ActiveAttemptRow[]> => overrides.activeAttempts ?? [],
			getFeaturedTryoutByUserId: async () => overrides.featured,
			getAttemptHistoryByUserId: async () => overrides.history ?? [],
			getFinishedAttemptsByTryoutIdAndUserId: async () => overrides.userFinishedAttempts ?? [],
			getFinishedAttemptResultByIdAndUserId: async () => overrides.result,
			getAttemptForReviewByIdAndUserId: async () => overrides.reviewAttempt,
			getSubtestNameById: async () => overrides.subtestName,
			getActiveSubtestQuestionsBySubtestIdAndAttemptId: async () => pendingRows.shift() ?? questionRows,
			getReviewSubtestQuestionsBySubtestIdAndAttemptId: async () => pendingRows.shift() ?? questionRows,
			getRankingsByTryoutId: async (query: RankingListQuery) => {
				overrides.rankingQueries?.push(query);
				return overrides.rankingRows ?? [];
			},
			getRankingByTryoutIdAndUserId: async () => overrides.userRanking,
			getSubtestScoringInputsByTryoutIds: async () => overrides.scoringInputs ?? [],
			getExportSubtestScoresByAttemptIds: async () => overrides.exportSubtestScores ?? [],
		});
	}

	function makeService(overrides: ReadRepositoryOverrides) {
		const tryoutRepository = makeRepository(overrides);
		const dependencies: TryoutServiceDependencies = {
			tryoutRepository,
			withTransaction: makeTestTransaction(tryoutRepository),
			reconcileFindAttempt: async (tryoutId: number, userId: string) => {
				overrides.reconciled = overrides.reconciled ?? [];
				overrides.reconciled.push({ tryoutId, userId });
				return (
					overrides.reconcileResult ?? {
						attempt: overrides.attempt,
						phase: { phase: "finished", autoSubmittedSubtestId: null },
					}
				);
			},
		};
		return { service: createTryoutService(dependencies), repository: tryoutRepository };
	}

	function baseOverrides(): ReadRepositoryOverrides {
		return {};
	}

	describe("tryout find (resume)", () => {
		test("rejects a tryout that is not published", async () => {
			const { service } = makeService({ ...baseOverrides(), tryout: undefined });
			await expect(service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
		});

		test("rejects a caller without an attempt or with a revoked attempt", async () => {
			const missing = makeService({ ...baseOverrides(), tryout, attempt: undefined });
			await expect(missing.service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "UNAUTHORIZED",
				message: "Gagal menemukan pengerjaan tryout.",
			});
			const revoked = makeService({
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, isRevoked: true },
			});
			await expect(revoked.service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "UNAUTHORIZED",
				message: "Gagal menemukan pengerjaan tryout.",
			});
		});

		test("returns a finished attempt with no current subtest", async () => {
			const { service } = makeService({
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, status: "finished" as const, completedAt: new Date(), score: 700 },
			});
			const found = await service.getTryout({ id: 1 }, caller);
			expect(found).toMatchObject({
				id: 1,
				currentSubtest: null,
				totalSubtests: 2,
				completedSubtests: 2,
			});
			expect(found.attempt.status).toBe("finished");
			expect(found.attempt.score).toBe(700);
		});

		test("chain-finishes an expired ongoing attempt via locked reconciliation", async () => {
			const expiredFirst = {
				...subtestAttemptOngoing,
				id: 5,
				subtestId: 10,
				deadline: new Date(Date.now() - 180 * 60_000),
			};
			const finishedSecond = {
				...subtestAttemptFinished,
				id: 6,
				subtestId: 11,
				completedAt: new Date(Date.now() - 140 * 60_000),
				autoSubmitted: true,
			};
			const overrides: ReadRepositoryOverrides = {
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, deadline: new Date(Date.now() - 60_000), subtestAttempts: [expiredFirst] },
				reconcileResult: {
					attempt: {
						...attempt,
						status: "finished",
						completedAt: finishedSecond.completedAt,
						score: 400,
						subtestAttempts: [{ ...expiredFirst, status: "finished", autoSubmitted: true }, finishedSecond],
					},
					phase: { phase: "finished", autoSubmittedSubtestId: 11 },
				},
			};
			const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
			expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
			expect(found).toMatchObject({
				currentSubtest: null,
				breakDeadline: null,
				autoSubmittedSubtestId: 11,
				totalSubtests: 2,
				completedSubtests: 2,
			});
			expect(found.attempt.status).toBe("finished");
			expect(found.attempt.score).toBe(400);
		});

		test("resumes the current subtest with its questions and deadline", async () => {
			const { service } = makeService({
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, subtestAttemptOngoing] },
			});
			const found = await service.getTryout({ id: 1 }, caller);
			expect(found).toMatchObject({
				totalSubtests: 2,
				completedSubtests: 1,
				overallDeadline: attempt.deadline,
			});
			expect(found.currentSubtest).toMatchObject({
				id: 11,
				name: "Second",
				deadline: subtestAttemptOngoing.deadline,
				status: "ongoing",
			});
			expect(found.currentSubtest?.questions).toEqual([
				{
					id: 21,
					content: {
						type: "doc",
						content: [{ type: "paragraph", content: [{ type: "text", text: "Berapa hasil 1 + 1?" }] }],
					},
					type: "multiple_choice",
					choices: [{ id: 31, content: "2", code: "A" }],
					userAnswer: {
						selectedChoiceId: 31,
						selectedChoiceIds: null,
						essayAnswer: null,
						isDoubtful: false,
					},
				},
			]);
		});

		test("presents an active break subtest as not_started without questions and zero locks", async () => {
			const breakEndsAt = new Date(Date.now() + 45_000);
			const breakOverallDeadline = new Date(breakEndsAt.getTime() + 30 * 60_000);
			const manualOverrides = baseOverrides();
			const manualFound = await makeService({
				...manualOverrides,
				tryout,
				attempt: { ...attempt, deadline: breakOverallDeadline, breakEndsAt, subtestAttempts: [subtestAttemptFinished] },
			}).service.getTryout({ id: 1 }, caller);
			expect(manualOverrides.reconciled).toBeUndefined();
			expect(manualFound.currentSubtest).toMatchObject({
				id: 11,
				questions: [],
				deadline: null,
				status: "not_started",
			});
			expect(manualFound.breakDeadline).toEqual(breakEndsAt);
			expect(manualFound.autoSubmittedSubtestId).toBeNull();

			const timeoutOverrides = baseOverrides();
			const timeoutFound = await makeService({
				...timeoutOverrides,
				tryout,
				attempt: {
					...attempt,
					deadline: breakOverallDeadline,
					breakEndsAt,
					subtestAttempts: [{ ...subtestAttemptFinished, autoSubmitted: true }],
				},
			}).service.getTryout({ id: 1 }, caller);
			expect(timeoutOverrides.reconciled).toBeUndefined();
			expect(timeoutFound.breakDeadline).toEqual(breakEndsAt);
			expect(timeoutFound.autoSubmittedSubtestId).toBe(10);
		});

		test("reconciles expired subtest into finished when all subtests are done", async () => {
			const finishedSecond = { ...subtestAttemptFinished, subtestId: 11, id: 7 };
			const overrides: ReadRepositoryOverrides = {
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, finishedSecond] },
				reconcileResult: {
					attempt: { ...attempt, status: "finished", subtestAttempts: [subtestAttemptFinished, finishedSecond] },
					phase: { phase: "finished", autoSubmittedSubtestId: null },
				},
			};
			const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
			expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
			expect(found.currentSubtest).toBeNull();
			expect(found.completedSubtests).toBe(2);
		});

		test("uses lock-free fast path when active subtest has not expired or attempt is finished", async () => {
			const activeOverrides = baseOverrides();
			const activeResult = await makeService({
				...activeOverrides,
				tryout,
				attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, subtestAttemptOngoing] },
			}).service.getTryout({ id: 1 }, caller);
			expect(activeOverrides.reconciled).toBeUndefined();
			expect(activeResult.autoSubmittedSubtestId).toBeNull();

			const finishedOverrides = baseOverrides();
			const finishedResult = await makeService({
				...finishedOverrides,
				tryout,
				attempt: { ...attempt, status: "finished", completedAt: new Date(), score: 750 },
			}).service.getTryout({ id: 1 }, caller);
			expect(finishedOverrides.reconciled).toBeUndefined();
			expect(finishedResult.autoSubmittedSubtestId).toBeNull();
		});

		test("reconciles expired ongoing subtest within 60s into break with autoSubmittedSubtestId", async () => {
			const subtestDeadline = new Date(Date.now() - 10_000);
			const breakEndsAt = new Date(subtestDeadline.getTime() + 60_000);
			const expiredFirst = { ...subtestAttemptOngoing, id: 5, subtestId: 10, deadline: subtestDeadline };
			const overrides: ReadRepositoryOverrides = {
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, subtestAttempts: [expiredFirst] },
				reconcileResult: {
					attempt: {
						...attempt,
						breakEndsAt,
						subtestAttempts: [
							{ ...expiredFirst, status: "finished", completedAt: subtestDeadline, autoSubmitted: true },
						],
					},
					phase: { phase: "break", nextSubtestId: 11, breakEndsAt, autoSubmittedSubtestId: 10 },
				},
			};
			const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
			expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
			expect(found.autoSubmittedSubtestId).toBe(10);
			expect(found.breakDeadline).toEqual(breakEndsAt);
			expect(found.currentSubtest).toMatchObject({ id: 11, status: "not_started", deadline: null, questions: [] });
			expect(found.completedSubtests).toBe(1);
		});

		test("reconciles expired break / offline advance to ongoing next subtest with null autoSubmittedSubtestId", async () => {
			const expiredFirst = { ...subtestAttemptOngoing, id: 5, subtestId: 10, deadline: new Date(Date.now() - 300_000) };
			const startedAt = new Date(expiredFirst.deadline.getTime() + 60_000);
			const openedSecond = {
				...subtestAttemptOngoing,
				id: 6,
				subtestId: 11,
				startedAt,
				deadline: new Date(Date.now() + 600_000),
			};
			const overrides: ReadRepositoryOverrides = {
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, subtestAttempts: [expiredFirst] },
				reconcileResult: {
					attempt: {
						...attempt,
						subtestAttempts: [
							{ ...expiredFirst, status: "finished", completedAt: expiredFirst.deadline, autoSubmitted: true },
							openedSecond,
						],
					},
					phase: { phase: "ongoing_subtest", subtestId: 11, startedAt, deadline: openedSecond.deadline },
				},
			};
			const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
			expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
			expect(found.autoSubmittedSubtestId).toBeNull();
			expect(found.breakDeadline).toBeNull();
			expect(found.currentSubtest).toMatchObject({ id: 11, status: "ongoing", deadline: openedSecond.deadline });
			expect(found.completedSubtests).toBe(1);
		});

		test("reconciles expired final subtest to finished status with autoSubmittedSubtestId", async () => {
			const expiredFinal = { ...subtestAttemptOngoing, id: 6, subtestId: 11, deadline: new Date(Date.now() - 60_000) };
			const overrides: ReadRepositoryOverrides = {
				...baseOverrides(),
				tryout,
				attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, expiredFinal] },
				reconcileResult: {
					attempt: {
						...attempt,
						status: "finished",
						completedAt: expiredFinal.deadline,
						score: 900,
						subtestAttempts: [
							subtestAttemptFinished,
							{ ...expiredFinal, status: "finished", completedAt: expiredFinal.deadline, autoSubmitted: true },
						],
					},
					phase: { phase: "finished", autoSubmittedSubtestId: 11 },
				},
			};
			const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
			expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
			expect(found.attempt.status).toBe("finished");
			expect(found.attempt.score).toBe(900);
			expect(found.currentSubtest).toBeNull();
			expect(found.autoSubmittedSubtestId).toBe(11);
		});
	});

	describe("featured tryout", () => {
		test("rejects a member with no published tryout", async () => {
			const { service } = makeService({ ...baseOverrides(), featured: undefined });
			await expect(service.getFeaturedTryout(caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Gagal menemukan paket Tryout!",
			});
		});

		test("maps the attempt state to a status", async () => {
			const { service } = makeService({
				...baseOverrides(),
				featured: {
					id: 1,
					title: "Tryout",
					passingGrade: 600,
					startsAt: null,
					endsAt: null,
					attemptId: 8,
					category: "utbk" as const,
					attemptStatus: null,
					startedAt: null,
					completedAt: null,
				},
			});
			expect(await service.getFeaturedTryout(caller)).toMatchObject({ id: 1, status: "not_started" });

			const { service: ongoing } = makeService({
				...baseOverrides(),
				featured: {
					id: 1,
					title: "Tryout",
					passingGrade: 600,
					startsAt: null,
					endsAt: null,
					attemptId: 8,
					category: "utbk" as const,
					attemptStatus: "ongoing" as const,
					startedAt: new Date(),
					completedAt: null,
				},
			});
			expect(await ongoing.getFeaturedTryout(caller)).toMatchObject({ status: "ongoing" });
		});
	});

	describe("tryout list", () => {
		test("marks published tryouts open by their window", async () => {
			const now = new Date();
			const rows = [
				{
					id: 1,
					title: "Open",
					passingGrade: 600,
					startsAt: null,
					endsAt: null,
					attemptId: null,
					attemptNumber: null,
					category: "utbk" as const,
					attemptStatus: null,
				},
				{
					id: 2,
					title: "Upcoming",
					passingGrade: 600,
					startsAt: new Date(now.getTime() + 60_000),
					endsAt: null,
					attemptId: null,
					attemptNumber: null,
					category: "utbk" as const,
					attemptStatus: null,
				},
				{
					id: 3,
					title: "Closed",
					passingGrade: 600,
					startsAt: null,
					endsAt: new Date(now.getTime() - 60_000),
					attemptId: null,
					attemptNumber: null,
					category: "utbk" as const,
					attemptStatus: null,
				},
				{
					id: 4,
					title: "Closing now",
					passingGrade: 600,
					startsAt: null,
					endsAt: new Date(now.getTime() + 60_000),
					attemptId: null,
					attemptNumber: null,
					category: "utbk" as const,
					attemptStatus: null,
				},
			];
			const listCalls: MemberListQuery[] = [];
			const tryoutRepository = createFakeTryoutRepository({
				getTryoutsForMember: async (query: MemberListQuery) => {
					listCalls.push(query);
					return rows;
				},
			});
			const service = createTryoutService({
				tryoutRepository,
				withTransaction: makeTestTransaction(tryoutRepository),
			});

			const listed = await service.getTryouts({ limit: 20, after: createDateIdCursor(rows[0]!.startsAt, 1) }, caller);

			expect(listed.items.map((item) => [item.id, item.isOpen])).toEqual([
				[1, true],
				[2, false],
				[3, false],
				[4, true],
			]);
			expect(listed.pageInfo).toEqual({
				hasNextPage: false,
				hasPreviousPage: true,
				startCursor: createDateIdCursor(rows[0]!.startsAt, 1),
				endCursor: createDateIdCursor(rows[3]!.startsAt, 4),
			});

			await service.getTryouts({ level: "tka", category: "smp" }, caller);
			expect(listCalls[1]).toMatchObject({
				userId: caller.id,
				level: "tka",
				category: "smp",
			});
		});
	});

	describe("active tryouts", () => {
		test("maps ongoing, break, and non-published active attempts", async () => {
			const ongoingDeadline = new Date("2100-01-01T10:00:00Z");
			const breakDeadline = new Date("2100-01-01T10:05:00Z");
			const activeAttempts: ActiveAttemptRow[] = [
				{
					id: 101,
					attemptNumber: 1,
					breakEndsAt: new Date("2100-01-01T09:59:00Z"),
					tryout: {
						id: 1,
						title: "UTBK Ongoing",
						category: "utbk",
						status: "published",
						subtests: [
							{ id: 10, name: "PU", order: 1 },
							{ id: 11, name: "PBM", order: 2 },
						],
					},
					subtestAttempts: [
						{ subtestId: 10, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") },
						{ subtestId: 11, status: "ongoing", deadline: ongoingDeadline },
					],
				},
				{
					id: 102,
					attemptNumber: 2,
					breakEndsAt: breakDeadline,
					tryout: {
						id: 2,
						title: "TKA Break",
						category: "sma",
						status: "published",
						subtests: [
							{ id: 20, name: "Matematika", order: 1 },
							{ id: 21, name: "Fisika", order: 2 },
							{ id: 22, name: "Kimia", order: 3 },
						],
					},
					subtestAttempts: [{ subtestId: 20, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") }],
				},
				{
					id: 103,
					attemptNumber: 1,
					breakEndsAt: null,
					tryout: {
						id: 3,
						title: "Draft Hidden",
						category: "sd",
						status: "draft",
						subtests: [{ id: 30, name: "Sub", order: 1 }],
					},
					subtestAttempts: [{ subtestId: 30, status: "ongoing", deadline: ongoingDeadline }],
				},
				{
					id: 104,
					attemptNumber: 1,
					breakEndsAt: null,
					tryout: null,
					subtestAttempts: [],
				},
				{
					id: 105,
					attemptNumber: 1,
					breakEndsAt: null,
					tryout: {
						id: 5,
						title: "All Finished",
						category: "smp",
						status: "published",
						subtests: [{ id: 50, name: "Only", order: 1 }],
					},
					subtestAttempts: [{ subtestId: 50, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") }],
				},
			];
			const { service } = makeService({ ...baseOverrides(), activeAttempts });

			const result = await service.getActiveAttempts(caller);

			expect(result).toEqual([
				{
					id: 1,
					attemptId: 101,
					attemptNumber: 1,
					title: "UTBK Ongoing",
					category: "utbk",
					totalSubtests: 2,
					completedSubtests: 1,
					activeSubtestName: "PBM",
					activeDeadline: ongoingDeadline,
					breakDeadline: null,
				},
				{
					id: 2,
					attemptId: 102,
					attemptNumber: 2,
					title: "TKA Break",
					category: "sma",
					totalSubtests: 3,
					completedSubtests: 1,
					activeSubtestName: "Fisika",
					activeDeadline: null,
					breakDeadline,
				},
				{
					id: 5,
					attemptId: 105,
					attemptNumber: 1,
					title: "All Finished",
					category: "smp",
					totalSubtests: 1,
					completedSubtests: 1,
					activeSubtestName: null,
					activeDeadline: null,
					breakDeadline: null,
				},
			]);
		});
	});

	describe("history and result", () => {
		test("normalizes history scores and keeps the tryout summary", async () => {
			const historyRow: HistoryRow = {
				id: 8,
				attemptNumber: 1,
				score: 700,
				status: "finished",
				startedAt: new Date(),
				completedAt: new Date(),
				tryout: { id: 1, title: "Tryout", category: "utbk" },
			};
			const { service } = makeService({ ...baseOverrides(), history: [historyRow] });
			const items = await service.getAttemptHistory(caller);
			expect(items).toEqual([
				{
					id: 8,
					attemptNumber: 1,
					score: 700,
					maxScore: 0,
					status: "finished",
					startedAt: historyRow.startedAt,
					completedAt: historyRow.completedAt,
					tryout: { id: 1, title: "Tryout", category: "utbk" },
				},
			]);
		});

		test("derives the history max score from the tryout's scoring maps", async () => {
			const historyRow: HistoryRow = {
				id: 8,
				attemptNumber: 1,
				score: 700,
				status: "finished",
				startedAt: new Date(),
				completedAt: new Date(),
				tryout: { id: 1, title: "Tryout", category: "utbk" },
			};
			const { service } = makeService({
				...baseOverrides(),
				history: [historyRow],
				scoringInputs: [
					{ tryoutId: 1, scoringMap: { "10": 800 }, questionCount: 10 },
					{ tryoutId: 2, scoringMap: null, questionCount: 5 },
				],
			});
			const items = await service.getAttemptHistory(caller);
			expect(items.map((item) => item.maxScore)).toEqual([800]);
		});

		test("rejects a result that is not the caller's finished attempt", async () => {
			const { service } = makeService({ ...baseOverrides(), result: undefined });
			await expect(service.getAttemptResult({ attemptId: 99 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Gagal menemukan pengerjaan tryout.",
			});
		});

		test("normalizes the result scores of the attempt and its subtests", async () => {
			const completedAt = new Date();
			const result: ResultRow = {
				id: 8,
				attemptNumber: 1,
				startedAt: new Date(),
				score: 700,
				deadline: new Date("2100-01-01"),
				completedAt,
				status: "finished",
				usedCredit: true,
				usedAccessCode: false,
				tryout: {
					id: 1,
					title: "Tryout",
					category: "utbk",
					passingGrade: 600,
					subtests: [{ id: 10, name: "First", duration: 30 }],
				},
				subtestAttempts: [{ id: 5, subtestId: 10, status: "finished", completedAt, score: 800 }],
			};
			const { service } = makeService({
				...baseOverrides(),
				result,
				scoringInputs: [{ tryoutId: 1, scoringMap: { "10": 800 }, questionCount: 10 }],
				exportSubtestScores: [{ tryoutAttemptId: 8, subtestId: 10, score: 800, correctCount: 8, questionCount: 10 }],
				userFinishedAttempts: [
					{ id: 8, attemptNumber: 1, score: 700, status: "finished", completedAt },
					{ id: 9, attemptNumber: 2, score: 850, status: "finished", completedAt },
				],
			});
			const found = await service.getAttemptResult({ attemptId: 8 }, caller);
			expect(found.score).toBe(700);
			expect(found.maxScore).toBe(800);
			expect(found.subtestAttempts).toEqual([
				{
					id: 5,
					subtestId: 10,
					status: "finished",
					completedAt,
					score: 800,
					correctCount: 8,
					questionCount: 10,
				},
			]);
			expect(found.isRetake).toBe(false);
			expect(found.allAttempts).toEqual([
				{ id: 8, attemptNumber: 1, score: 700, status: "finished", completedAt },
				{ id: 9, attemptNumber: 2, score: 850, status: "finished", completedAt },
			]);
		});

		test("uses TKA maxScore 100 for history and result regardless of scoringMap", async () => {
			const completedAt = new Date();
			const historyRow: HistoryRow = {
				id: 8,
				attemptNumber: 1,
				score: 66.67,
				status: "finished",
				startedAt: new Date(),
				completedAt,
				tryout: { id: 1, title: "TKA SMA", category: "sma" },
			};
			const result: ResultRow = {
				id: 8,
				attemptNumber: 1,
				startedAt: new Date(),
				score: 66.67,
				deadline: new Date("2100-01-01"),
				completedAt,
				status: "finished",
				usedCredit: false,
				usedAccessCode: false,
				tryout: {
					id: 1,
					title: "TKA SMA",
					category: "sma",
					passingGrade: 60,
					subtests: [{ id: 10, name: "Matematika", duration: 30 }],
				},
				subtestAttempts: [{ id: 5, subtestId: 10, status: "finished", completedAt, score: 66.67 }],
			};
			const { service } = makeService({
				...baseOverrides(),
				history: [historyRow],
				result,
				scoringInputs: [{ tryoutId: 1, scoringMap: { "3": 900 }, questionCount: 3 }],
				exportSubtestScores: [{ tryoutAttemptId: 8, subtestId: 10, score: 66.67, correctCount: 2, questionCount: 3 }],
			});
			const history = await service.getAttemptHistory(caller);
			expect(history[0]?.maxScore).toBe(100);
			expect(history[0]?.score).toBe(66.67);

			const found = await service.getAttemptResult({ attemptId: 8 }, caller);
			expect(found.maxScore).toBe(100);
			expect(found.score).toBe(66.67);
			expect(found.subtestAttempts[0]).toMatchObject({ score: 66.67, correctCount: 2, questionCount: 3 });
		});

		test("populates allAttempts and marks isRetake for retake results", async () => {
			const completedAt1 = new Date("2026-01-01T10:00:00Z");
			const completedAt2 = new Date("2026-01-02T10:00:00Z");
			const userFinishedAttempts: UserFinishedAttemptSummary[] = [
				{ id: 8, attemptNumber: 1, score: 650, status: "finished", completedAt: completedAt1 },
				{ id: 9, attemptNumber: 2, score: 820, status: "finished", completedAt: completedAt2 },
			];
			const result: ResultRow = {
				id: 9,
				attemptNumber: 2,
				startedAt: new Date("2026-01-02T09:00:00Z"),
				score: 820,
				deadline: new Date("2100-01-01"),
				completedAt: completedAt2,
				status: "finished",
				usedCredit: false,
				usedAccessCode: false,
				tryout: {
					id: 1,
					title: "Tryout",
					category: "utbk",
					passingGrade: 600,
					subtests: [{ id: 10, name: "First", duration: 30 }],
				},
				subtestAttempts: [{ id: 6, subtestId: 10, status: "finished", completedAt: completedAt2, score: 820 }],
			};
			const { service } = makeService({
				...baseOverrides(),
				result,
				userFinishedAttempts,
				scoringInputs: [{ tryoutId: 1, scoringMap: { "10": 900 }, questionCount: 10 }],
			});

			const found = await service.getAttemptResult({ attemptId: 9 }, caller);

			expect(found.attemptNumber).toBe(2);
			expect(found.isRetake).toBe(true);
			expect(found.allAttempts).toEqual(userFinishedAttempts);
		});
	});

	describe("subtest review", () => {
		test("rejects an attempt the caller does not own", async () => {
			const { service } = makeService({ ...baseOverrides(), reviewAttempt: undefined });
			await expect(service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Gagal menemukan pengerjaan tryout.",
			});
		});

		test("rejects a subtest that is not finished", async () => {
			const { service } = makeService({
				...baseOverrides(),
				reviewAttempt: {
					id: 8,
					attemptNumber: 1,
					subtestAttempts: [subtestAttemptOngoing],
				},
			});
			await expect(service.getAttemptReview({ attemptId: 8, subtestId: 11 }, caller)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtest belum selesai atau tidak ditemukan.",
			});
		});

		test("always exposes discussions and essay correct answers for finished subtests", async () => {
			const essayRows = [
				{
					questionId: 22,
					questionContent: "Jelaskan!",
					questionContentJson: null,
					questionType: "essay" as const,
					essayCorrectAnswer: "Kunci esai",
					discussion: "Pembahasan esai",
					discussionJson: null,
					choiceId: null,
					choiceContent: null,
					choiceCode: null,
					isCorrectChoice: null,
					userSelectedChoiceId: null,
					userSelectedChoiceIds: null,
					userEssayAnswer: "Jawaban",
					userIsDoubtful: false,
				},
			];
			const free = makeService({
				...baseOverrides(),
				reviewAttempt: {
					id: 8,
					attemptNumber: 1,
					subtestAttempts: [subtestAttemptFinished],
				},
				subtestName: { name: "First" },
				subtestQuestionRows: [[...questionRows, ...essayRows]],
			});
			const result = await free.service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller);
			expect(result.questions[0]?.discussion).toEqual({
				type: "doc",
				content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan" }] }],
			});
			expect(result.questions[1]?.discussion).toEqual({
				type: "doc",
				content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan esai" }] }],
			});
			expect(result.questions[1]?.essayCorrectAnswer).toBe("Kunci esai");
			expect(result.subtest).toEqual({ name: "First" });
			expect(result.attemptNumber).toBe(1);
			expect(result.isRetake).toBe(false);
		});

		test("marks retake attempts in review response", async () => {
			const { service } = makeService({
				...baseOverrides(),
				reviewAttempt: {
					id: 9,
					attemptNumber: 2,
					tryout: { id: 1, title: "Tryout", category: "utbk" },
					subtestAttempts: [subtestAttemptFinished],
				},
				subtestName: { name: "First" },
				subtestQuestionRows: [questionRows],
			});

			const result = await service.getAttemptReview({ attemptId: 9, subtestId: 10 }, caller);

			expect(result.attemptNumber).toBe(2);
			expect(result.isRetake).toBe(true);
		});

		test("rejects a removed subtest after the attempt check", async () => {
			const { service } = makeService({
				...baseOverrides(),
				reviewAttempt: {
					id: 8,
					attemptNumber: 1,
					subtestAttempts: [subtestAttemptFinished],
				},
				subtestName: undefined,
			});
			await expect(service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Subtest tidak ditemukan",
			});
		});
	});

	describe("tryout ranking", () => {
		test("rejects missing and draft tryouts", async () => {
			const missing = makeService({ ...baseOverrides(), tryoutById: undefined });
			await expect(missing.service.getRankings({ id: 99 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});

			const draft = makeService({
				...baseOverrides(),
				tryoutById: { ...tryout, status: "draft" },
			});
			await expect(draft.service.getRankings({ id: 1 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
		});

		test("returns leaderboard items, composite cursors, and global myRank percentile for published and archived tryouts", async () => {
			const completedAt = new Date("2025-06-15T10:00:00.000Z");
			const rankingQueries: RankingListQuery[] = [];
			const { service } = makeService({
				...baseOverrides(),
				tryoutById: { ...tryout, status: "archived" },
				rankingQueries,
				rankingRows: [
					{
						id: 11,
						rank: 1,
						userId: "user-a",
						name: "Alice",
						targetUniversityName: "UI",
						targetStudyProgramName: "Ilmu Komputer",
						score: 850.5,
						completedAt,
					},
					{
						id: 12,
						rank: 2,
						userId: "user-1",
						name: "Budi",
						targetUniversityName: null,
						targetStudyProgramName: null,
						score: 700,
						completedAt: null,
					},
					{
						id: 13,
						rank: 3,
						userId: "user-c",
						name: "Citra",
						targetUniversityName: "ITB",
						targetStudyProgramName: "STEI",
						score: 600,
						completedAt,
					},
				],
				userRanking: {
					rank: 2,
					score: 700,
					totalParticipants: 4,
					countStrictlyHigher: 2,
				},
			});

			const result = await service.getRankings({ id: 1, limit: 2, search: "  budi  ", universityId: 5 }, caller);

			expect(rankingQueries).toEqual([
				{
					tryoutId: 1,
					limit: 2,
					backward: false,
					cursor: undefined,
					search: "budi",
					universityId: 5,
				},
			]);
			expect(result.items).toEqual([
				{
					rank: 1,
					userId: "user-a",
					name: "Alice",
					targetUniversityName: "UI",
					targetStudyProgramName: "Ilmu Komputer",
					score: 850.5,
				},
				{
					rank: 2,
					userId: "user-1",
					name: "Budi",
					targetUniversityName: null,
					targetStudyProgramName: null,
					score: 700,
				},
			]);
			expect(result.myRank).toEqual({
				rank: 2,
				score: 700,
				totalParticipants: 4,
				percentile: 75,
			});
			expect(result.pageInfo).toEqual({
				hasNextPage: true,
				hasPreviousPage: false,
				startCursor: createRankingCursor(850.5, completedAt, 11),
				endCursor: createRankingCursor(700, null, 12),
			});
		});

		test("withholds leaderboard items and returns null myRank when caller has no eligible official attempt", async () => {
			const rankingQueries: RankingListQuery[] = [];
			const { service } = makeService({
				...baseOverrides(),
				tryoutById: tryout,
				rankingQueries,
				rankingRows: [],
				userRanking: undefined,
			});

			const result = await service.getRankings({ id: 1, search: "   " }, caller);

			expect(rankingQueries).toEqual([]);
			expect(result.myRank).toBeNull();
			expect(result.items).toEqual([]);
		});
	});

	describe("tryout preview", () => {
		const basePreview: TryoutPreviewRow = {
			id: 1,
			title: "Tryout UTBK #1",
			description: "Simulasi lengkap",
			category: "utbk",
			passingGrade: 650,
			startsAt: null,
			endsAt: null,
			subtests: [
				{ id: 10, name: "Penalaran Umum", description: "Logika", duration: 30, order: 1, questionCount: 20 },
				{ id: 11, name: "Literasi", description: null, duration: 45, order: 2, questionCount: 0 },
			],
		};

		test("rejects a draft, archived, or missing tryout with NOT_FOUND", async () => {
			const { service } = makeService({ ...baseOverrides(), preview: undefined });
			await expect(service.getTryoutPreview({ id: 999 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan.",
			});
		});

		test("returns ordered subtests with questionCount and null attempt metadata before start", async () => {
			const { service } = makeService({
				...baseOverrides(),
				preview: basePreview,
				rawAttempt: undefined,
			});
			const result = await service.getTryoutPreview({ id: 1 }, caller);
			expect(result).toEqual({
				...basePreview,
				isOpen: true,
				attemptId: null,
				attemptNumber: null,
				attemptStatus: null,
			});
		});

		test("marks upcoming and expired published tryouts as closed", async () => {
			const now = Date.now();
			const { service: upcoming } = makeService({
				...baseOverrides(),
				preview: { ...basePreview, startsAt: new Date(now + 60_000), endsAt: null },
			});
			expect((await upcoming.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(false);

			const { service: expired } = makeService({
				...baseOverrides(),
				preview: { ...basePreview, startsAt: null, endsAt: new Date(now - 60_000) },
			});
			expect((await expired.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(false);

			const { service: openWindow } = makeService({
				...baseOverrides(),
				preview: {
					...basePreview,
					startsAt: new Date(now - 60_000),
					endsAt: new Date(now + 60_000),
				},
			});
			expect((await openWindow.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(true);
		});

		test("includes prior attempt metadata and hides revoked attempts", async () => {
			const existing = makeAttemptRow({ id: 42, attemptNumber: 2, status: "ongoing" });
			const { service } = makeService({
				...baseOverrides(),
				preview: basePreview,
				rawAttempt: existing,
			});
			const result = await service.getTryoutPreview({ id: 1 }, caller);
			expect(result).toMatchObject({
				id: 1,
				isOpen: true,
				attemptId: 42,
				attemptNumber: 2,
				attemptStatus: "ongoing",
			});

			const finished = makeAttemptRow({ id: 43, attemptNumber: 1, status: "finished" });
			const { service: finishedService } = makeService({
				...baseOverrides(),
				preview: basePreview,
				rawAttempt: finished,
			});
			expect(await finishedService.getTryoutPreview({ id: 1 }, caller)).toMatchObject({
				attemptId: 43,
				attemptNumber: 1,
				attemptStatus: "finished",
			});

			const revoked = makeAttemptRow({ id: 44, attemptNumber: 1, status: "finished", isRevoked: true });
			const { service: revokedService } = makeService({
				...baseOverrides(),
				preview: basePreview,
				rawAttempt: revoked,
			});
			expect(await revokedService.getTryoutPreview({ id: 1 }, caller)).toMatchObject({
				attemptId: null,
				attemptNumber: null,
				attemptStatus: null,
			});
		});
	});
});

describe("start tryout", () => {
	const caller: Session["user"] = {
		id: "user-1",
		name: "user-1",
		email: "user-1@example.com",
		emailVerified: false,
		image: null,
		createdAt: new Date(),
		updatedAt: new Date(),
		role: "user",
		premiumExpiresAt: null,
		tryoutCredits: 2,
		targetUniversityId: null,
		targetStudyProgramId: null,
	};
	const subtests = [
		{
			id: 10,
			tryoutId: 1,
			name: "Subtest",
			description: null,
			duration: 30,
			questionOrder: "sequential",
			order: 1,
			scoringMap: null,
			createdAt: null,
			updatedAt: null,
		},
	];
	const tryout: TryoutWithSubtests = {
		id: 1,
		title: "Tryout",
		description: null,
		passingGrade: 600,
		category: "utbk" as const,
		status: "published" as const,
		startsAt: null,
		endsAt: null,
		createdAt: null,
		updatedAt: null,
		subtests,
	};
	const attemptRow: AttemptRow = {
		id: 99,
		userId: "user-1",
		tryoutId: 1,
		attemptNumber: 1,
		startedAt: new Date(),
		deadline: new Date("2100-01-01"),
		completedAt: null,
		breakEndsAt: null,
		status: "ongoing" as const,
		score: null,
		submittedImageUrl: null,
		isRevoked: false,
		usedCredit: false,
		usedAccessCode: false,
		accessCodeId: null,
	};

	type InsertedAttempt = AttemptInsert;
	type InsertedSubtestAttempt = { tryoutAttemptId: number; subtestId: number; deadline: Date };
	type Deduction = { userId: string; tryoutAttemptId: number; note: string };

	type RepositoryRows = {
		tryout?: TryoutWithSubtests | undefined;
		attempts?: Array<AttemptRow | undefined>;
		attempt?: AttemptRow | undefined;
		lockedAttempt?: AttemptRow | undefined;
		hasLockedAttemptOverride?: boolean;
		lockCalls?: number;
		insertConflict?: boolean;
		insertedAttemptId?: number;
		insertedAttempts: InsertedAttempt[];
		insertedSubtestAttempts: InsertedSubtestAttempt[];
		deductions: Deduction[];
	};

	function makeRepository(rows: RepositoryRows): TryoutRepository {
		const pending = rows.attempts ? [...rows.attempts] : [];
		return createFakeTryoutRepository({
			getPublishedTryoutWithSubtestsById: async () => rows.tryout,
			getAttemptByTryoutIdAndUserId: async () => (pending.length > 0 ? pending.shift() : rows.attempt),
			lockAttemptByTryoutIdAndUserIdForUpdate: async () => {
				rows.lockCalls = (rows.lockCalls ?? 0) + 1;
				return rows.hasLockedAttemptOverride ? rows.lockedAttempt : rows.attempt;
			},
			createAttempt: async (values: InsertedAttempt) => {
				rows.insertedAttempts.push(values);
				if (rows.insertConflict) return undefined;
				return { ...attemptRow, ...values, id: rows.insertedAttemptId ?? attemptRow.id };
			},
			createSubtestAttempt: async (values: InsertedSubtestAttempt) => {
				rows.insertedSubtestAttempts.push(values);
				return {
					id: 6,
					tryoutAttemptId: values.tryoutAttemptId,
					subtestId: values.subtestId,
					startedAt: new Date(),
					completedAt: null,
					deadline: values.deadline,
					status: "ongoing" as const,
					score: null,
					autoSubmitted: false,
				};
			},
		});
	}

	function makeService(rows: RepositoryRows) {
		const tryoutRepository = makeRepository(rows);
		const withTransaction = makeTestTransaction(tryoutRepository, {
			deductCreditForTryoutAttempt: async (deduction: Deduction) => {
				rows.deductions.push(deduction);
				return { balanceAfter: 1 };
			},
		});
		return { service: createTryoutService({ tryoutRepository, withTransaction }), repository: tryoutRepository };
	}

	function emptyRows(overrides: Partial<RepositoryRows> = {}): RepositoryRows {
		return {
			tryout,
			insertedAttempts: [],
			insertedSubtestAttempts: [],
			deductions: [],
			...overrides,
		};
	}

	describe("start tryout service", () => {
		test("rejects a missing published tryout", async () => {
			const rows = emptyRows({ tryout: undefined });
			const { service } = makeService(rows);
			await expect(service.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});
			await expect(service.startTryout({ id: 1 }, caller)).rejects.toBeInstanceOf(DomainError);
		});

		test("rejects a tryout outside its open window", async () => {
			const notOpen = emptyRows({ tryout: { ...tryout, startsAt: new Date("2100-01-01") } });
			const { service: notOpenService } = makeService(notOpen);
			await expect(notOpenService.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tryout belum dimulai",
			});

			const closed = emptyRows({ tryout: { ...tryout, endsAt: new Date("2000-01-01") } });
			const { service: closedService } = makeService(closed);
			await expect(closedService.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tryout sudah selesai",
			});
		});

		test("starts a tryout for free and opens the first subtest", async () => {
			const rows = emptyRows();
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1 }, { ...caller, tryoutCredits: 0 });

			expect(result).toMatchObject({
				id: 99,
				submittedImageUrl: null,
				usedCredit: false,
				usedAccessCode: false,
				accessCodeId: null,
				score: null,
			});
			if (!("overallDeadline" in result) || !result.overallDeadline) {
				throw new Error("expected an overallDeadline on a new attempt");
			}
			expect(result.overallDeadline.getTime()).toBeGreaterThan(Date.now());
			expect(rows.deductions).toEqual([]);
			expect(rows.insertedAttempts).toEqual([
				{
					tryoutId: 1,
					userId: "user-1",
					attemptNumber: 1,
					submittedImageUrl: null,
					deadline: result.overallDeadline,
					usedCredit: false,
					usedAccessCode: false,
					accessCodeId: null,
				},
			]);
			expect(rows.insertedSubtestAttempts).toEqual([
				{ tryoutAttemptId: 99, subtestId: 10, deadline: result.overallDeadline },
			]);
		});

		test("ignores legacy access inputs without charging credits or storing proofs", async () => {
			const rows = emptyRows();
			const { service } = makeService(rows);

			const result = await service.startTryout(
				{ id: 1, imageUrl: "proof.png", useCredit: true, accessCode: "CODE" },
				caller,
			);

			expect(result).toMatchObject({
				id: 99,
				submittedImageUrl: null,
				usedCredit: false,
				usedAccessCode: false,
				accessCodeId: null,
			});
			expect(rows.deductions).toEqual([]);
			expect(rows.insertedAttempts[0]).toMatchObject({
				submittedImageUrl: null,
				usedCredit: false,
				usedAccessCode: false,
				accessCodeId: null,
			});
			expect(rows.insertedSubtestAttempts).toHaveLength(1);
		});

		test("returns the attempt that already exists without starting another", async () => {
			const existing: AttemptRow = { ...attemptRow, id: 42, score: 700, isRevoked: false };
			const rows = emptyRows({ attempts: [existing] });
			const { service } = makeService(rows);

			expect(await service.startTryout({ id: 1 }, caller)).toMatchObject({ id: 42, score: 700 });
			expect(rows.insertedAttempts).toEqual([]);
			expect(rows.insertedSubtestAttempts).toEqual([]);
		});

		test("rejects a revoked attempt", async () => {
			const revoked: AttemptRow = { ...attemptRow, isRevoked: true };
			const rows = emptyRows({ attempts: [revoked] });
			const { service } = makeService(rows);

			await expect(service.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "FORBIDDEN",
				message: "Pengerjaan telah dibatalkan",
			});
		});

		test("returns the existing attempt when createAttempt hits a concurrent conflict", async () => {
			const existing: AttemptRow = { ...attemptRow, id: 55, score: 750, isRevoked: false };
			const rows = emptyRows({
				attempts: [undefined, existing],
				insertConflict: true,
			});
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1 }, caller);

			expect(result).toMatchObject({ id: 55, score: 750 });
			expect("overallDeadline" in result).toBe(false);
			expect(rows.insertedSubtestAttempts).toEqual([]);
		});

		test("rejects a revoked attempt found after a concurrent insert conflict", async () => {
			const revoked: AttemptRow = { ...attemptRow, isRevoked: true };
			const rows = emptyRows({
				attempts: [undefined, revoked],
				insertConflict: true,
			});
			const { service } = makeService(rows);

			await expect(service.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "FORBIDDEN",
				message: "Pengerjaan telah dibatalkan",
			});
			expect(rows.insertedSubtestAttempts).toEqual([]);
		});

		test("rejects a tryout without subtests", async () => {
			const rows = emptyRows({ tryout: { ...tryout, subtests: [] } });
			const { service } = makeService(rows);

			await expect(service.startTryout({ id: 1 }, caller)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tryout tidak memiliki subtest",
			});
			expect(rows.insertedAttempts).toEqual([]);
		});

		test("includes (subtests.length - 1) * 60_000 break buffer in overallDeadline for multi-subtest tryouts", async () => {
			const multiSubtests = [
				{ ...subtests[0]!, id: 10, order: 1, duration: 30 },
				{ ...subtests[0]!, id: 11, order: 2, duration: 20 },
				{ ...subtests[0]!, id: 12, order: 3, duration: 15 },
			];
			const rows = emptyRows({ tryout: { ...tryout, subtests: multiSubtests } });
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1 }, caller);
			if (!("overallDeadline" in result) || !result.overallDeadline) {
				throw new Error("expected an overallDeadline on a new attempt");
			}
			const firstDeadline = rows.insertedSubtestAttempts[0]!.deadline;
			expect(result.overallDeadline.getTime() - firstDeadline.getTime()).toBe((20 + 15 + 2) * 60_000);
			expect(rows.insertedSubtestAttempts).toEqual([{ tryoutAttemptId: 99, subtestId: 10, deadline: firstDeadline }]);
		});

		test("rejects retake when no prior attempt exists", async () => {
			const rows = emptyRows();
			const { service } = makeService(rows);

			await expect(service.startTryout({ id: 1, retake: true }, caller)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Belum ada pengerjaan tryout yang selesai untuk diulang",
			});
			expect(rows.lockCalls).toBeUndefined();
			expect(rows.insertedAttempts).toEqual([]);
		});

		test("resumes an ongoing attempt even when retake is true", async () => {
			const ongoing: AttemptRow = { ...attemptRow, id: 42, status: "ongoing" };
			const rows = emptyRows({ attempt: ongoing });
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1, retake: true }, caller);

			expect(result).toMatchObject({ id: 42, status: "ongoing" });
			expect("overallDeadline" in result).toBe(false);
			expect(rows.lockCalls).toBeUndefined();
			expect(rows.insertedAttempts).toEqual([]);
		});

		test("returns a finished attempt without creating a retake when retake is not true", async () => {
			const finished: AttemptRow = { ...attemptRow, id: 42, status: "finished", score: 710, completedAt: new Date() };
			const rows = emptyRows({ attempt: finished });
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1, retake: false }, caller);

			expect(result).toMatchObject({ id: 42, status: "finished", score: 710 });
			expect("overallDeadline" in result).toBe(false);
			expect(rows.lockCalls).toBeUndefined();
			expect(rows.insertedAttempts).toEqual([]);
		});

		test("creates attempt 2 and opens its first subtest when retaking a finished attempt", async () => {
			const finished: AttemptRow = {
				...attemptRow,
				id: 42,
				attemptNumber: 1,
				status: "finished",
				score: 710,
				completedAt: new Date(),
			};
			const rows = emptyRows({ attempt: finished, insertedAttemptId: 100 });
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1, retake: true }, caller);

			expect(result).toMatchObject({
				id: 100,
				attemptNumber: 2,
				submittedImageUrl: null,
				usedCredit: false,
				usedAccessCode: false,
				accessCodeId: null,
			});
			if (!("overallDeadline" in result) || !result.overallDeadline) {
				throw new Error("expected an overallDeadline on a retake attempt");
			}
			expect(rows.lockCalls).toBe(1);
			expect(rows.insertedAttempts).toEqual([
				{
					tryoutId: 1,
					userId: "user-1",
					attemptNumber: 2,
					submittedImageUrl: null,
					deadline: result.overallDeadline,
					usedCredit: false,
					usedAccessCode: false,
					accessCodeId: null,
				},
			]);
			expect(rows.insertedSubtestAttempts).toEqual([
				{ tryoutAttemptId: 100, subtestId: 10, deadline: result.overallDeadline },
			]);
		});

		test("handles locked attempt state changes inside the retake transaction", async () => {
			const finished: AttemptRow = { ...attemptRow, id: 42, attemptNumber: 1, status: "finished" };
			const ongoing2: AttemptRow = { ...attemptRow, id: 100, attemptNumber: 2, status: "ongoing" };

			const missingLocked = emptyRows({
				attempts: [finished],
				hasLockedAttemptOverride: true,
				lockedAttempt: undefined,
			});
			await expect(
				makeService(missingLocked).service.startTryout({ id: 1, retake: true }, caller),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Belum ada pengerjaan tryout yang selesai untuk diulang",
			});

			const revokedLocked = emptyRows({
				attempts: [finished],
				hasLockedAttemptOverride: true,
				lockedAttempt: { ...finished, isRevoked: true },
			});
			await expect(
				makeService(revokedLocked).service.startTryout({ id: 1, retake: true }, caller),
			).rejects.toMatchObject({
				code: "FORBIDDEN",
				message: "Pengerjaan telah dibatalkan",
			});

			const concurrentOngoing = emptyRows({
				attempts: [finished],
				hasLockedAttemptOverride: true,
				lockedAttempt: ongoing2,
			});
			const resumed = await makeService(concurrentOngoing).service.startTryout({ id: 1, retake: true }, caller);
			expect(resumed).toMatchObject({ id: 100, attemptNumber: 2, status: "ongoing" });
			expect("overallDeadline" in resumed).toBe(false);
			expect(concurrentOngoing.insertedAttempts).toEqual([]);
		});

		test("returns the existing attempt when retake createAttempt hits a concurrent conflict", async () => {
			const finished: AttemptRow = { ...attemptRow, id: 42, attemptNumber: 1, status: "finished" };
			const ongoing2: AttemptRow = { ...attemptRow, id: 100, attemptNumber: 2, status: "ongoing" };
			const rows = emptyRows({
				attempts: [finished, ongoing2],
				hasLockedAttemptOverride: true,
				lockedAttempt: finished,
				insertConflict: true,
			});
			const { service } = makeService(rows);

			const result = await service.startTryout({ id: 1, retake: true }, caller);

			expect(result).toMatchObject({ id: 100, attemptNumber: 2, status: "ongoing" });
			expect("overallDeadline" in result).toBe(false);
			expect(rows.insertedSubtestAttempts).toEqual([]);
		});
	});
});

describe("start subtest", () => {
	const base = new Date("2026-01-01T10:00:00.000Z");
	const atMinutes = (minutes: number) => new Date(base.getTime() + minutes * 60_000);
	const subtest = {
		id: 10,
		tryoutId: 1,
		name: "Subtest",
		description: null,
		duration: 30,
		questionOrder: "sequential",
		order: 1,
		scoringMap: null,
		createdAt: null,
		updatedAt: null,
	};
	const subtestAttempt: SubtestAttemptRow = {
		id: 5,
		tryoutAttemptId: 2,
		subtestId: 10,
		startedAt: base,
		completedAt: atMinutes(20),
		deadline: atMinutes(30),
		status: "finished",
		score: 75,
		autoSubmitted: false,
	};
	const attempt: SubtestStartAttempt = {
		id: 2,
		status: "ongoing",
		deadline: atMinutes(61),
		breakEndsAt: atMinutes(21),
		isRevoked: false,
		subtestAttempts: [subtestAttempt],
		tryout: { id: 1, subtests: [subtest, { ...subtest, id: 11, order: 2 }] },
	};

	type StartRows = {
		attempts?: Array<SubtestStartAttempt | undefined>;
		attempt?: SubtestStartAttempt | undefined;
		lockedCalls?: number;
		inserted: SubtestAttemptInsert[];
		breakUpdates: Array<{ attemptId: number; breakEndsAt: Date | null; deadline: Date }>;
		finishedSubtests: Array<{ id: number; completedAt?: Date; autoSubmitted?: boolean }>;
		finishedAttempts: number[];
		savedScores: Array<{ attemptId: number; scores: TryoutScoreResult }>;
		insertedScore?: number | null;
	};

	function makeService(rows: StartRows) {
		const pending = rows.attempts ? [...rows.attempts] : [];
		const tryoutRepository = createFakeTryoutRepository({
			lockAttemptByTryoutIdAndUserIdForUpdate: async () => {
				rows.lockedCalls = (rows.lockedCalls ?? 0) + 1;
				return undefined;
			},
			getAttemptForSubtestStartByTryoutIdAndUserId: async () => (pending.length > 0 ? pending.shift() : rows.attempt),
			createSubtestAttempts: async (values) => {
				rows.inserted.push(...values);
				return values.map((value, index) => ({
					id: 6 + index,
					tryoutAttemptId: value.tryoutAttemptId,
					subtestId: value.subtestId,
					startedAt: value.startedAt ?? base,
					completedAt: value.completedAt ?? null,
					deadline: value.deadline,
					status: value.status ?? "ongoing",
					score: rows.insertedScore ?? null,
					autoSubmitted: value.autoSubmitted ?? false,
				}));
			},
			updateAttemptBreakAndDeadline: async (attemptId, breakEndsAt, deadline) => {
				rows.breakUpdates.push({ attemptId, breakEndsAt, deadline });
			},
			finishSubtestAttempt: async (id, options) => {
				rows.finishedSubtests.push({ id, ...options });
			},
			finishAttempt: async (id) => {
				rows.finishedAttempts.push(id);
			},
			getSubtestAttemptScoreInputsByAttemptId: async () => [
				{ id: 5, subtestId: 10, scoringMap: null },
				{ id: 6, subtestId: 11, scoringMap: null },
			],
			getAnswersWithSelectedChoiceByAttemptId: async (): Promise<ScoringAnswerRow[]> => [
				{ questionId: 1, selectedChoiceId: 2, selectedChoiceIds: null, essayAnswer: null, selectedChoiceCorrect: true },
			],
			getSubtestQuestionsForScoringBySubtestIds: async () => [
				{ subtestId: 10, questionId: 1, type: "multiple_choice", essayCorrectAnswer: null },
				{ subtestId: 11, questionId: 2, type: "multiple_choice", essayCorrectAnswer: null },
			],
			getChoiceCorrectnessByQuestionIds: async () => [],
			updateAttemptScores: async (attemptId, scores) => {
				rows.savedScores.push({ attemptId, scores });
			},
		});
		return createTryoutService({ tryoutRepository, withTransaction: makeTestTransaction(tryoutRepository) });
	}

	function baseRows(overrides: Partial<StartRows> = {}): StartRows {
		return {
			attempt,
			inserted: [],
			breakUpdates: [],
			finishedSubtests: [],
			finishedAttempts: [],
			savedScores: [],
			...overrides,
		};
	}

	describe("start subtest service", () => {
		test("locks attempt and returns an existing subtest attempt idempotently", async () => {
			const rows = baseRows();
			const service = makeService(rows);
			expect(await service.startSubtest(1, 10, "user", atMinutes(20))).toEqual({ ...subtestAttempt, score: 75 });
			expect(rows.lockedCalls).toBe(1);
			expect(rows.inserted).toEqual([]);
			expect(rows.breakUpdates).toEqual([]);
		});

		test("allows early skip-break during break, clears breakEndsAt, and shrinks overallDeadline", async () => {
			const rows = baseRows({ insertedScore: 75 });
			const service = makeService(rows);
			const now = new Date(atMinutes(20).getTime() + 20_000);
			const created = await service.startSubtest(1, 11, "user", now);

			expect(rows.lockedCalls).toBe(1);
			expect(rows.inserted).toEqual([
				{
					tryoutAttemptId: 2,
					subtestId: 11,
					startedAt: now,
					deadline: new Date(now.getTime() + 30 * 60_000),
					status: "ongoing",
					completedAt: null,
					autoSubmitted: false,
				},
			]);
			expect(rows.breakUpdates).toEqual([
				{ attemptId: 2, breakEndsAt: null, deadline: new Date(now.getTime() + 30 * 60_000) },
			]);
			expect(created.score).toBe(75);
		});

		test("starts from breakEndsAt when break already elapsed", async () => {
			const rows = baseRows();
			const service = makeService(rows);
			await service.startSubtest(1, 11, "user", atMinutes(25));

			expect(rows.inserted).toEqual([
				{
					tryoutAttemptId: 2,
					subtestId: 11,
					startedAt: atMinutes(21),
					deadline: atMinutes(51),
					status: "ongoing",
					completedAt: null,
					autoSubmitted: false,
				},
			]);
			expect(rows.breakUpdates).toEqual([{ attemptId: 2, breakEndsAt: null, deadline: atMinutes(51) }]);
		});

		test("finishes and scores attempt when offline time expired the target subtest too", async () => {
			const rows = baseRows();
			const service = makeService(rows);
			const created = await service.startSubtest(1, 11, "user", atMinutes(120));

			expect(created).toMatchObject({ subtestId: 11, status: "finished", autoSubmitted: true, score: 0 });
			expect(rows.finishedAttempts).toEqual([2]);
			expect(rows.savedScores).toEqual([
				{
					attemptId: 2,
					scores: {
						subtests: [
							{ subtestAttemptId: 5, subtestId: 10, score: 1000, correct: 1, total: 1 },
							{ subtestAttemptId: 6, subtestId: 11, score: 0, correct: 0, total: 1 },
						],
						totalScore: 500,
					},
				},
			]);
		});

		test("rejects missing, revoked, missing-tryout, finished, unknown-subtest, and out-of-order starts", async () => {
			const missing = makeService(baseRows({ attempt: undefined }));
			await expect(missing.startSubtest(1, 10, "user", base)).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Anda belum memulai tryout ini",
			});

			const revoked = makeService(baseRows({ attempt: { ...attempt, isRevoked: true } }));
			await expect(revoked.startSubtest(1, 11, "user", base)).rejects.toMatchObject({
				code: "FORBIDDEN",
				message: "Pengerjaan telah dibatalkan",
			});

			const noTryout = makeService(baseRows({ attempt: { ...attempt, tryout: null, subtestAttempts: [] } }));
			await expect(noTryout.startSubtest(1, 10, "user", base)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Tryout tidak ditemukan",
			});

			const service = makeService(
				baseRows({
					attempts: [
						attempt,
						{ ...attempt, status: "finished" },
						{
							...attempt,
							breakEndsAt: null,
							subtestAttempts: [{ ...subtestAttempt, status: "ongoing", completedAt: null, deadline: atMinutes(30) }],
						},
					],
				}),
			);
			await expect(service.startSubtest(1, 99, "user", atMinutes(21))).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Subtest tidak ditemukan",
			});
			await expect(service.startSubtest(1, 11, "user", atMinutes(70))).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tryout telah berakhir",
			});
			await expect(service.startSubtest(1, 11, "user", atMinutes(10))).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Selesaikan subtest sebelumnya terlebih dahulu",
			});
			await expect(missing.startSubtest(1, 10, "user", base)).rejects.toBeInstanceOf(DomainError);
		});
	});
});

describe("active subtest", () => {
	type RecordedAnswer = { attemptId: number; questionId: number; fields: AnswerFields };

	function makeRepository(rows: {
		attempt?: ActiveSessionAttempt | undefined;
		answers: RecordedAnswer[];
		toggles: Array<{ attemptId: number; questionId: number }>;
		validQuestionIds?: number[];
	}) {
		return createFakeTryoutRepository({
			getOngoingAttemptByTryoutIdAndUserId: async () => rows.attempt,
			isQuestionInSubtest: async (_subtestId: number, questionId: number) =>
				rows.validQuestionIds ? rows.validQuestionIds.includes(questionId) : true,
			upsertAnswer: async (attemptId: number, questionId: number, fields: AnswerFields) => {
				rows.answers.push({ attemptId, questionId, fields });
			},
			toggleAnswerDoubtful: async (attemptId: number, questionId: number) => {
				rows.toggles.push({ attemptId, questionId });
			},
		});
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
			const service = createTryoutService({ tryoutRepository });
			expect(await service.requireActiveSubtest(1, "user-1")).toEqual({ attemptId: 42, subtestId: 1 });
		});

		test("rejects missing attempts and missing active subtests", async () => {
			const missing = createTryoutService({ tryoutRepository: makeRepository({ answers: [], toggles: [] }) });
			const finished = createTryoutService({
				tryoutRepository: makeRepository({
					attempt: sessionWith([{ status: "finished", deadline: new Date(0) }]),
					answers: [],
					toggles: [],
				}),
			});
			await expect(missing.requireActiveSubtest(1, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tidak ada pengerjaan yang aktif",
			});
			await expect(finished.requireActiveSubtest(1, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tidak ada subtest yang aktif",
			});
		});

		test("rejects an expired subtest and permits a future deadline", async () => {
			const expired = createTryoutService({
				tryoutRepository: makeRepository({
					attempt: sessionWith([{ status: "ongoing", deadline: new Date(0) }]),
					answers: [],
					toggles: [],
				}),
			});
			const future = createTryoutService({
				tryoutRepository: makeRepository({
					attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
					answers: [],
					toggles: [],
				}),
			});
			await expect(expired.requireActiveSubtest(1, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Batas waktu subtest telah habis",
			});
			expect(await future.requireActiveSubtest(1, "user-1")).toEqual({ attemptId: 42, subtestId: 1 });
		});

		test("reports expected failures as DomainError", async () => {
			const service = createTryoutService({ tryoutRepository: makeRepository({ answers: [], toggles: [] }) });
			await expect(service.requireActiveSubtest(1, "user-1")).rejects.toBeInstanceOf(DomainError);
		});

		test("saves the answer field matching the answer type against the active attempt", async () => {
			const answers: RecordedAnswer[] = [];
			const tryoutRepository = makeRepository({
				attempt: sessionWith([{ status: "ongoing", deadline: new Date("2100-01-01") }]),
				answers,
				toggles: [],
			});
			const service = createTryoutService({ tryoutRepository });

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
			const service = createTryoutService({ tryoutRepository: makeRepository({ answers, toggles: [] }) });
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
			const service = createTryoutService({ tryoutRepository });

			await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).resolves.toEqual({
				success: true,
			});
			expect(toggles).toEqual([{ attemptId: 42, questionId: 5 }]);
		});

		test("does not toggle when the session is rejected", async () => {
			const toggles: Array<{ attemptId: number; questionId: number }> = [];
			const service = createTryoutService({ tryoutRepository: makeRepository({ answers: [], toggles }) });
			await expect(service.toggleRaguRagu({ tryoutId: 1, questionId: 5 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Tidak ada pengerjaan yang aktif",
			});
			expect(toggles).toEqual([]);
		});

		test("rejects saveAnswer and toggleRaguRagu when question does not belong to the active subtest", async () => {
			const answers: RecordedAnswer[] = [];
			const toggles: Array<{ attemptId: number; questionId: number }> = [];
			const service = createTryoutService({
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
			const service = createTryoutService({
				tryoutRepository: makeRepository({
					attempt: sessionWith([{ status: "ongoing", deadline: exactDeadline }]),
					answers,
					toggles,
				}),
			});

			setSystemTime(exactDeadline);
			try {
				await expect(service.requireActiveSubtest(1, "user-1")).rejects.toMatchObject({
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
				const duringBreak = createTryoutService({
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

				const expiredBreak = createTryoutService({
					tryoutRepository: makeRepository({
						attempt: sessionWith(
							[{ status: "finished", deadline: new Date(now.getTime() - 70_000) }],
							new Date(now.getTime() - 10_000),
						),
						answers: [],
						toggles: [],
					}),
				});
				await expect(expiredBreak.requireActiveSubtest(1, "user-1")).rejects.toMatchObject({
					code: "BAD_REQUEST",
					message: "Subtes belum dimulai",
				});
			} finally {
				setSystemTime();
			}
		});
	});
});

describe("submit", () => {
	const deadline = new Date("2100-01-01");
	const subtests = [makeSubtest({ id: 1, name: "First", order: 1 }), makeSubtest({ id: 2, name: "Second", order: 2 })];
	const attemptRow = makeAttemptRow({ deadline });
	const ongoingSubtestAttempt = makeSubtestAttempt({ deadline });
	const attempt: SubmissionAttempt = {
		...attemptRow,
		subtestAttempts: [ongoingSubtestAttempt],
		tryout: { ...makeTryout(), subtests },
	};

	type InsertedSubtestAttempt = {
		tryoutAttemptId: number;
		subtestId: number;
		deadline: Date;
		startedAt?: Date;
		status?: "not_started" | "ongoing" | "finished";
		completedAt?: Date | null;
		autoSubmitted?: boolean;
	};

	type FinishOptions = { completedAt?: Date; autoSubmitted?: boolean };

	type ServiceRows = {
		attempts?: Array<SubmissionAttempt | undefined>;
		attempt?: SubmissionAttempt | undefined;
		attemptById?: SubmissionAttempt | undefined;
		expiredAttemptIds?: number[];
		failingAttemptIds?: number[];
		sweepQueries?: Array<{ now: Date; limit: number }>;
		lockedCalls?: number;
		lockedByIdCalls?: number[];
		finishedSubtestAttempts: number[];
		finishedSubtestDetails?: Array<{ id: number; options?: FinishOptions }>;
		finishedAttempts: number[];
		finishedAttemptDetails?: Array<{ id: number; options?: FinishOptions }>;
		savedScores: Array<{ attemptId: number; scores: TryoutScoreResult }>;
		insertedSubtestAttempts: InsertedSubtestAttempt[];
		breakUpdates?: Array<{ attemptId: number; breakEndsAt: Date | null; deadline: Date }>;
		scoreInputs?: Array<{ id: number; subtestId: number; scoringMap: Record<string, number> | null }>;
		questionPairs?: Array<{ subtestId: number; questionId: number }>;
	};

	function makeRepository(rows: ServiceRows): TryoutRepository {
		const pending = rows.attempts ? [...rows.attempts] : [];
		return createFakeTryoutRepository({
			lockAttemptByTryoutIdAndUserIdForUpdate: async () => {
				rows.lockedCalls = (rows.lockedCalls ?? 0) + 1;
				return rows.attempt;
			},
			lockAttemptByIdForUpdate: async (id: number) => {
				rows.lockedByIdCalls = rows.lockedByIdCalls ?? [];
				rows.lockedByIdCalls.push(id);
				return rows.attemptById ?? rows.attempt;
			},
			getAttemptForSubmissionByTryoutIdAndUserId: async () => (pending.length > 0 ? pending.shift() : rows.attempt),
			getAttemptForSubmissionById: async () => rows.attemptById ?? rows.attempt,
			getSubtestAttemptScoreInputsByAttemptId: async () =>
				rows.scoreInputs ?? [{ id: 5, subtestId: 1, scoringMap: null }],
			getAnswersWithSelectedChoiceByAttemptId: async (): Promise<ScoringAnswerRow[]> => [
				{
					questionId: 11,
					selectedChoiceId: 21,
					selectedChoiceIds: null,
					essayAnswer: null,
					selectedChoiceCorrect: true,
				},
			],
			getSubtestQuestionsForScoringBySubtestIds: async () =>
				(rows.questionPairs ?? [{ subtestId: 1, questionId: 11 }]).map((pair) => ({
					subtestId: pair.subtestId,
					questionId: pair.questionId,
					type: "multiple_choice" as const,
					essayCorrectAnswer: null,
				})),
			getChoiceCorrectnessByQuestionIds: async () => [],
			getExpiredOngoingAttemptIds: async (now: Date, limit: number) => {
				rows.sweepQueries = rows.sweepQueries ?? [];
				rows.sweepQueries.push({ now, limit });
				return rows.expiredAttemptIds ?? [];
			},
			finishSubtestAttempt: async (id: number, options?: FinishOptions) => {
				rows.finishedSubtestAttempts.push(id);
				rows.finishedSubtestDetails = rows.finishedSubtestDetails ?? [];
				rows.finishedSubtestDetails.push({ id, options });
			},
			finishAttempt: async (id: number, options?: FinishOptions) => {
				if (rows.failingAttemptIds?.includes(id)) throw new Error("write failed");
				rows.finishedAttempts.push(id);
				rows.finishedAttemptDetails = rows.finishedAttemptDetails ?? [];
				rows.finishedAttemptDetails.push({ id, options });
			},
			updateAttemptScores: async (attemptId: number, scores: TryoutScoreResult) => {
				rows.savedScores.push({ attemptId, scores });
			},
			createSubtestAttempts: async (values: InsertedSubtestAttempt[]) => {
				rows.insertedSubtestAttempts.push(...values);
				return values.map((value, i) => ({ ...ongoingSubtestAttempt, ...value, id: 6 + i }));
			},
			updateAttemptBreakAndDeadline: async (attemptId: number, breakEndsAt: Date | null, deadline: Date) => {
				rows.breakUpdates = rows.breakUpdates ?? [];
				rows.breakUpdates.push({ attemptId, breakEndsAt, deadline });
			},
		});
	}

	function makeService(rows: ServiceRows) {
		const tryoutRepository = makeRepository(rows);
		return {
			service: createTryoutService({ tryoutRepository, withTransaction: makeTestTransaction(tryoutRepository) }),
			repository: tryoutRepository,
		};
	}

	describe("tryout submission", () => {
		test("requires an active attempt for both submission workflows", async () => {
			const { service } = makeService({
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(service.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Gagal menemukan pengerjaan tryout.",
			});
			await expect(service.submitTryout({ tryoutId: 1 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Gagal menemukan pengerjaan tryout.",
			});
		});

		test("rejects submission of an inactive subtest", async () => {
			const { service } = makeService({
				attempt: {
					...attempt,
					subtestAttempts: [{ ...ongoingSubtestAttempt, status: "not_started" as const }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(service.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtest tidak aktif",
			});
		});

		test("rejects unknown, removed, or revoked attempts", async () => {
			const { service } = makeService({
				attempt,
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(service.submitSubtest({ tryoutId: 1, subtestId: 99 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtest tidak aktif",
			});

			const removed = makeService({
				attempt: {
					...attempt,
					subtestAttempts: [{ ...ongoingSubtestAttempt, subtestId: 3 }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(removed.service.submitSubtest({ tryoutId: 1, subtestId: 3 }, "user-1")).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Subtest tidak aktif",
			});

			const revoked = makeService({
				attempt: { ...attempt, isRevoked: true },
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(revoked.service.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1")).rejects.toMatchObject({
				code: "FORBIDDEN",
				message: "Pengerjaan telah dibatalkan",
			});
		});

		test("moves to 60s break on manual submit without inserting the next subtest row", async () => {
			const submitNow = new Date("2026-01-01T10:10:00.000Z");
			const expectedBreak = new Date("2026-01-01T10:11:00.000Z");
			const expectedOverall = new Date("2026-01-01T10:41:00.000Z");
			const rows: ServiceRows = {
				attempt,
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			const result = await service.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1", submitNow);

			expect(result).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: 2,
				breakDeadline: expectedBreak,
				autoCompletedByTimer: false,
			});
			expect(rows.lockedCalls).toBe(1);
			expect(rows.finishedSubtestAttempts).toEqual([5]);
			expect(rows.finishedSubtestDetails?.[0]?.options?.autoSubmitted).toBe(false);
			expect(rows.breakUpdates).toEqual([{ attemptId: 8, breakEndsAt: expectedBreak, deadline: expectedOverall }]);
			expect(rows.finishedAttempts).toEqual([]);
			expect(rows.savedScores).toEqual([]);
			expect(rows.insertedSubtestAttempts).toEqual([]);
		});

		test("finishes the tryout on the last subtest and saves the calculated scores", async () => {
			const rows: ServiceRows = {
				attempt: { ...attempt, subtestAttempts: [{ ...ongoingSubtestAttempt, subtestId: 2 }] },
				finishedSubtestAttempts: [],
				finishedSubtestDetails: [],
				finishedAttempts: [],
				finishedAttemptDetails: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			const result = await service.submitSubtest({ tryoutId: 1, subtestId: 2 }, "user-1");

			expect(result).toEqual({ success: true, tryoutCompleted: true, score: 1000, autoCompletedByTimer: false });
			expect(rows.finishedSubtestAttempts).toEqual([5]);
			expect(rows.finishedSubtestDetails?.[0]?.options?.autoSubmitted).toBe(false);
			expect(rows.finishedAttempts).toEqual([8]);
			expect(rows.finishedAttemptDetails?.[0]?.options?.autoSubmitted).toBe(true);
			expect(rows.savedScores).toEqual([
				{
					attemptId: 8,
					scores: {
						subtests: [{ subtestAttemptId: 5, subtestId: 1, score: 1000, correct: 1, total: 1 }],
						totalScore: 1000,
					},
				},
			]);
		});

		test("marks timeout submit autoSubmitted=true, enters break or chain-advances, and succeeds past attempt.deadline", async () => {
			const subtestDeadline = new Date("2026-01-01T10:30:00.000Z");
			const attemptDeadline = new Date("2026-01-01T11:01:00.000Z");

			const withinBreakRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: attemptDeadline,
					subtestAttempts: [{ ...ongoingSubtestAttempt, deadline: subtestDeadline }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const withinBreakResult = await makeService(withinBreakRows).service.submitSubtest(
				{ tryoutId: 1, subtestId: 1 },
				"user-1",
				new Date("2026-01-01T10:30:20.000Z"),
			);
			expect(withinBreakResult).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: 2,
				breakDeadline: new Date("2026-01-01T10:31:00.000Z"),
				autoCompletedByTimer: true,
			});
			expect(withinBreakRows.insertedSubtestAttempts).toEqual([]);

			const lateNonFinal = new Date("2026-01-01T10:35:00.000Z");
			const nonFinalRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: attemptDeadline,
					subtestAttempts: [{ ...ongoingSubtestAttempt, deadline: subtestDeadline }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const nonFinalService = makeService(nonFinalRows).service;
			const nonFinalResult = await nonFinalService.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1", lateNonFinal);
			expect(nonFinalResult).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: 2,
				breakDeadline: null,
				autoCompletedByTimer: true,
			});
			expect(nonFinalRows.finishedSubtestDetails).toEqual([
				{ id: 5, options: { completedAt: subtestDeadline, autoSubmitted: true } },
			]);
			expect(nonFinalRows.insertedSubtestAttempts[0]).toMatchObject({
				tryoutAttemptId: 8,
				subtestId: 2,
				startedAt: new Date("2026-01-01T10:31:00.000Z"),
				deadline: attemptDeadline,
				status: "ongoing",
			});

			const finalDeadline = new Date("2026-01-01T11:01:00.000Z");
			const pastAttemptDeadline = new Date("2026-01-01T11:15:00.000Z");
			const finalRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: attemptDeadline,
					subtestAttempts: [{ ...ongoingSubtestAttempt, subtestId: 2, deadline: finalDeadline }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const finalResult = await makeService(finalRows).service.submitSubtest(
				{ tryoutId: 1, subtestId: 2 },
				"user-1",
				pastAttemptDeadline,
			);
			expect(finalResult).toEqual({ success: true, tryoutCompleted: true, score: 1000, autoCompletedByTimer: true });
			expect(finalRows.finishedSubtestDetails).toEqual([
				{ id: 5, options: { completedAt: finalDeadline, autoSubmitted: true } },
			]);
			expect(finalRows.finishedAttemptDetails).toEqual([
				{ id: 8, options: { completedAt: finalDeadline, autoSubmitted: true } },
			]);
		});

		test("returns idempotent result with zero writes when retrying manual or timeout submit", async () => {
			const breakEndsAt = new Date("2026-01-01T10:31:00.000Z");
			const nonFinalRows: ServiceRows = {
				attempt: {
					...attempt,
					breakEndsAt,
					subtestAttempts: [{ ...ongoingSubtestAttempt, status: "finished", autoSubmitted: true }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const retryDuringBreak = await makeService(nonFinalRows).service.submitSubtest(
				{ tryoutId: 1, subtestId: 1 },
				"user-1",
				new Date("2026-01-01T10:30:30.000Z"),
			);
			expect(retryDuringBreak).toEqual({
				success: true,
				tryoutCompleted: false,
				nextSubtestId: 2,
				breakDeadline: breakEndsAt,
				autoCompletedByTimer: true,
			});
			expect(nonFinalRows.finishedSubtestAttempts).toEqual([]);
			expect(nonFinalRows.insertedSubtestAttempts).toEqual([]);
			expect(nonFinalRows.breakUpdates).toBeUndefined();

			const manualFinalRows: ServiceRows = {
				attempt: {
					...attempt,
					status: "finished",
					score: 850,
					subtestAttempts: [
						{ ...ongoingSubtestAttempt, status: "finished", autoSubmitted: false },
						{ ...ongoingSubtestAttempt, id: 6, subtestId: 2, status: "finished", autoSubmitted: false },
					],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const retryFinalManual = await makeService(manualFinalRows).service.submitSubtest(
				{ tryoutId: 1, subtestId: 2 },
				"user-1",
			);
			expect(retryFinalManual).toEqual({
				success: true,
				tryoutCompleted: true,
				score: 850,
				autoCompletedByTimer: false,
			});
			expect(manualFinalRows.finishedSubtestAttempts).toEqual([]);
			expect(manualFinalRows.finishedAttempts).toEqual([]);
			expect(manualFinalRows.savedScores).toEqual([]);
		});

		test("reconcileFindAttempt locks, enters break, chain-advances, and avoids duplicate writes", async () => {
			const subtestDeadline = new Date("2026-01-01T10:30:00.000Z");
			const breakRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: new Date("2026-01-01T11:01:00.000Z"),
					subtestAttempts: [{ ...ongoingSubtestAttempt, deadline: subtestDeadline }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const reconciledBreak = await makeService(breakRows).service.reconcileFindAttempt(
				1,
				"user-1",
				new Date("2026-01-01T10:30:20.000Z"),
			);
			expect(breakRows.lockedCalls).toBe(1);
			expect(reconciledBreak.phase).toEqual({
				phase: "break",
				nextSubtestId: 2,
				breakEndsAt: new Date("2026-01-01T10:31:00.000Z"),
				autoSubmittedSubtestId: 1,
			});
			expect(breakRows.breakUpdates).toEqual([
				{
					attemptId: 8,
					breakEndsAt: new Date("2026-01-01T10:31:00.000Z"),
					deadline: new Date("2026-01-01T11:01:00.000Z"),
				},
			]);

			const expiredRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: new Date("2026-01-01T11:01:00.000Z"),
					subtestAttempts: [{ ...ongoingSubtestAttempt, deadline: subtestDeadline }],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const reconciled = await makeService(expiredRows).service.reconcileFindAttempt(
				1,
				"user-1",
				new Date("2026-01-01T10:35:00.000Z"),
			);
			expect(expiredRows.lockedCalls).toBe(1);
			expect(reconciled.phase).toEqual({
				phase: "ongoing_subtest",
				subtestId: 2,
				startedAt: new Date("2026-01-01T10:31:00.000Z"),
				deadline: new Date("2026-01-01T11:01:00.000Z"),
			});
			expect(expiredRows.insertedSubtestAttempts).toHaveLength(1);

			const raceRows: ServiceRows = {
				attempt: {
					...attempt,
					deadline: new Date("2026-01-01T11:01:00.000Z"),
					subtestAttempts: [
						{ ...ongoingSubtestAttempt, status: "finished", autoSubmitted: true },
						{ ...ongoingSubtestAttempt, id: 6, subtestId: 2, deadline: new Date("2026-01-01T10:50:00.000Z") },
					],
				},
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const raced = await makeService(raceRows).service.reconcileFindAttempt(
				1,
				"user-1",
				new Date("2026-01-01T10:35:00.000Z"),
			);
			expect(raced.phase.phase).toBe("ongoing_subtest");
			expect(raceRows.finishedSubtestAttempts).toEqual([]);
			expect(raceRows.insertedSubtestAttempts).toEqual([]);
		});

		test("submitTryout finishes the attempt and saves the scores in one transaction", async () => {
			const rows: ServiceRows = {
				attempt,
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			const result = await service.submitTryout({ tryoutId: 1 }, "user-1");

			expect(result).toEqual({ success: true, score: 1000 });
			expect(rows.lockedCalls).toBe(1);
			expect(rows.insertedSubtestAttempts).toMatchObject([
				{ tryoutAttemptId: 8, subtestId: 2, status: "finished", autoSubmitted: false },
			]);
			expect(rows.finishedAttempts).toEqual([8]);
			expect(rows.finishedAttemptDetails).toEqual([
				{ id: 8, options: { completedAt: expect.any(Date), autoSubmitted: false } },
			]);
			expect(rows.savedScores).toHaveLength(1);
		});

		test("submitTryout scores TKA on 0-100 scale and counts unattempted subtests with questions as 0", async () => {
			const tkaAttempt: SubmissionAttempt = {
				...attempt,
				tryout: {
					...attempt.tryout!,
					category: "sma",
				},
			};
			const rows: ServiceRows = {
				attempt: tkaAttempt,
				scoreInputs: [{ id: 5, subtestId: 1, scoringMap: { "1": 900 } }],
				questionPairs: [
					{ subtestId: 1, questionId: 11 },
					{ subtestId: 2, questionId: 12 },
				],
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			const result = await service.submitTryout({ tryoutId: 1 }, "user-1");

			expect(result).toEqual({ success: true, score: 50 });
			expect(rows.savedScores).toEqual([
				{
					attemptId: 8,
					scores: {
						subtests: [{ subtestAttemptId: 5, subtestId: 1, score: 100, correct: 1, total: 1 }],
						totalScore: 50,
					},
				},
			]);
		});

		test("finalizeExpiredAttempt inserts missing subtests before scoring across all subtests", async () => {
			const rows: ServiceRows = {
				attemptById: {
					...attempt,
					deadline: new Date("2026-01-01T11:01:00.000Z"),
					subtestAttempts: [{ ...ongoingSubtestAttempt, deadline: new Date("2026-01-01T10:30:00.000Z") }],
				},
				scoreInputs: [
					{ id: 5, subtestId: 1, scoringMap: null },
					{ id: 6, subtestId: 2, scoringMap: null },
				],
				questionPairs: [
					{ subtestId: 1, questionId: 11 },
					{ subtestId: 2, questionId: 12 },
				],
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			await service.finalizeExpiredAttempt(8);

			expect(rows.lockedByIdCalls).toEqual([8]);
			expect(rows.insertedSubtestAttempts).toMatchObject([
				{ tryoutAttemptId: 8, subtestId: 2, status: "finished", autoSubmitted: true },
			]);
			expect(rows.finishedAttempts).toEqual([8]);
			expect(rows.finishedAttemptDetails).toEqual([
				{ id: 8, options: { completedAt: expect.any(Date), autoSubmitted: true } },
			]);
			expect(rows.savedScores).toEqual([
				{
					attemptId: 8,
					scores: {
						subtests: [
							{ subtestAttemptId: 5, subtestId: 1, score: 1000, correct: 1, total: 1 },
							{ subtestAttemptId: 6, subtestId: 2, score: 0, correct: 0, total: 1 },
						],
						totalScore: 500,
					},
				},
			]);
		});

		test("sweeps expired attempts and keeps going when one fails", async () => {
			const errorLog = spyOn(console, "error").mockImplementation(() => {});
			const rows: ServiceRows = {
				expiredAttemptIds: [8, 9, 10],
				failingAttemptIds: [9],
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);
			const now = new Date("2100-01-01");

			expect(await service.sweepExpiredAttempts(now)).toEqual({ finalized: 2, failedAttemptIds: [9] });
			expect(rows.sweepQueries).toEqual([{ now, limit: 200 }]);
			expect(rows.finishedAttempts).toEqual([8, 10]);
			expect(rows.savedScores.map((savedScore) => savedScore.attemptId)).toEqual([8, 10]);
			expect(errorLog).toHaveBeenCalledTimes(1);
			expect(errorLog.mock.calls[0]?.[0]).toContain("9");

			errorLog.mockRestore();
		});

		test("sweeps nothing when no attempt has expired", async () => {
			const rows: ServiceRows = {
				expiredAttemptIds: [],
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			};
			const { service } = makeService(rows);

			expect(await service.sweepExpiredAttempts()).toEqual({ finalized: 0, failedAttemptIds: [] });
			expect(rows.finishedAttempts).toEqual([]);
		});

		test("reports expected failures as DomainError", async () => {
			const { service } = makeService({
				finishedSubtestAttempts: [],
				finishedAttempts: [],
				savedScores: [],
				insertedSubtestAttempts: [],
			});
			await expect(service.submitSubtest({ tryoutId: 1, subtestId: 1 }, "user-1")).rejects.toBeInstanceOf(DomainError);
		});
	});
});
