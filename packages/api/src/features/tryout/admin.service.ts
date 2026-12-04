import type { TryoutCategory, TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
import { readTiptapContent } from "@/lib/content-utils";
import { DomainError } from "@/lib/domain-error";
import { buildIdCursorPage, decodeIdPage } from "@/lib/pagination/cursor";
import { pickDefined } from "@/lib/utils";
import { generateAccessCode, hashAccessCode } from "./access-code";
import { type AccessCodeRepository, createAccessCodeRepository } from "./access-code.repository";
import { createTryoutAdminRepository, type TryoutAdminRepository } from "./admin.repository";
import { isTkaCategory } from "./scoring";
import { createScoringRepository, type ScoringRepository } from "./scoring.repository";
import { createSubtestQuestionRepository, type SubtestQuestionRepository } from "./subtest-question.repository";
import { runAdminTransaction, type TryoutAdminTransaction } from "./transaction";

<<<<<<< HEAD
export type AdminScoringRepository = Pick<ScoringRepository, "findTryoutIdBySubtestId" | "recalculateForTryouts">;

export type TryoutAdminDependencies = {
	admin: Omit<TryoutAdminRepository, "listRecentWithCounts">;
	accessCodes: AccessCodeRepository;
	subtestQuestions: SubtestQuestionRepository;
	scoring?: AdminScoringRepository;
	withTransaction?: <T>(
		fn: (
			tx: TryoutAdminTransaction<Omit<TryoutAdminRepository, "listRecentWithCounts">, SubtestQuestionRepository>,
		) => Promise<T>,
	) => Promise<T>;
};
=======
export type AdminServiceRepository = Pick<
	TryoutRepository,
	| "insertTryout"
	| "listForAdmin"
	| "countForAdmin"
	| "findTryoutById"
	| "findTryoutId"
	| "listSubtestsForTryout"
	| "updateTryout"
	| "deleteTryout"
	| "findAccessCode"
	| "listAccessCodes"
	| "insertAccessCode"
	| "updateAccessCodeStatus"
	| "listAttemptsWithUsers"
	| "listSubtestAttemptScores"
	| "listAttemptRanks"
	| "listExportAttempts"
	| "listExportSubtestScores"
	| "findSubtestById"
	| "maxSubtestOrder"
	| "insertSubtest"
	| "updateSubtest"
	| "deleteSubtest"
	| "listSubtestQuestions"
	| "findSubtestQuestion"
	| "listSubtestQuestionIds"
	| "maxQuestionOrder"
	| "insertSubtestQuestion"
	| "insertSubtestQuestions"
	| "updateSubtestQuestionOrder"
	| "deleteSubtestQuestions"
	| "deleteSubtestQuestion"
>;
>>>>>>> e94a952 (feat(tryout): populate global attempt ranks in admin list and align export eligibility)

export type CreateTryoutInput = {
	title: string;
	description?: string | null;
	category: TryoutCategory;
	status?: TryoutStatus;
	startsAt?: string;
	endsAt?: string;
};

export type UpdateTryoutInput = {
	id: number;
	title?: string;
	description?: string | null;
	category?: TryoutCategory;
	status?: TryoutStatus;
	startsAt?: string;
	endsAt?: string;
};

export type ListTryoutInput = {
	limit?: number;
	after?: string;
	before?: string;
	search?: string;
	category?: TryoutCategory;
	status?: TryoutStatus;
	sort?: "terbaru" | "terlama";
};

export type ListAccessCodeInput = { id: number };

export type CreateAccessCodeInput = {
	id: number;
	label?: string;
	code?: string;
	expiresAt?: string;
	maxUses?: number;
};

export type UpdateAccessCodeStatusInput = { id: number; accessCodeId: number; isActive: boolean };

export type CreateSubtestInput = {
	tryoutId: number;
	name: string;
	description?: string;
	duration?: number;
	questionOrder?: "random" | "sequential";
};

export type UpdateSubtestInput = {
	id: number;
	name?: string;
	description?: string | null;
	duration?: number;
	questionOrder?: "random" | "sequential";
	scoringMap?: Record<string, number> | null;
};

export type PaginatedByTryoutInput = { id: number; limit?: number; after?: string; before?: string };
export type BySubtestInput = { subtestId: number };
export type AddQuestionInput = { subtestId: number; questionId: number; order?: number };
export type BulkQuestionsInput = { subtestId: number; questionIds: number[] };

const noopAdminScoring: AdminScoringRepository = {
	findTryoutIdBySubtestId: async () => undefined,
	recalculateForTryouts: async () => {},
};

function areScoringMapsEqual(
	a: Record<string, number> | null | undefined,
	b: Record<string, number> | null | undefined,
) {
	if (!a && !b) return true;
	if (!a || !b) return false;
	const aKeys = Object.keys(a);
	const bKeys = Object.keys(b);
	if (aKeys.length !== bKeys.length) return false;
	return aKeys.every((key) => a[key] === b[key]);
}

export function createTryoutAdminService({
	admin,
	accessCodes,
	subtestQuestions,
	scoring = noopAdminScoring,
	withTransaction = (fn) => fn({ admin, subtestQuestions, scoring }),
}: TryoutAdminDependencies) {
	return {
		async create(input: CreateTryoutInput) {
			const created = await admin.insertTryout({
				title: input.title,
				description: input.description ?? null,
				category: input.category,
				status: input.status ?? "draft",
				startsAt: input.startsAt ? new Date(input.startsAt) : null,
				endsAt: input.endsAt ? new Date(input.endsAt) : null,
			});
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat tryout");
			return { message: "Tryout berhasil dibuat", id: created.id };
		},

		async list(input: ListTryoutInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);
			const newestFirst = input.sort !== "terlama";

			const [rows, totalCount] = await Promise.all([
				admin.listForAdmin({
					limit,
					backward: isBackward,
					cursorId,
					search: input.search,
					category: input.category,
					status: input.status,
					newestFirst,
				}),
				admin.countForAdmin({
					search: input.search,
					category: input.category,
					status: input.status,
				}),
			]);

			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);

			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async find(input: { id: number }) {
			const tryoutData = await admin.findTryoutById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const subtestsData = await admin.listSubtestsForTryout(input.id);

			return {
				tryout: tryoutData,
				subtests: subtestsData,
			};
		},

		async update(input: UpdateTryoutInput) {
			const updateData = {
				...pickDefined({
					title: input.title,
					description: input.description !== undefined ? (input.description ?? null) : undefined,
					category: input.category,
					status: input.status,
					startsAt: input.startsAt !== undefined ? (input.startsAt ? new Date(input.startsAt) : null) : undefined,
					endsAt: input.endsAt !== undefined ? (input.endsAt ? new Date(input.endsAt) : null) : undefined,
				}),
				updatedAt: new Date(),
			};

			await withTransaction(async ({ admin: txAdmin, scoring: txScoring }) => {
				const existing = await txAdmin.findTryoutById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				const updated = await txAdmin.updateTryout(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				if (input.category !== undefined && isTkaCategory(existing.category) !== isTkaCategory(input.category)) {
					await txScoring.recalculateForTryouts([input.id]);
				}
			});

			return { message: "Tryout berhasil diperbarui" };
		},

		async remove(input: { id: number }) {
			const removed = await admin.deleteTryout(input.id);
			if (!removed) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			return { message: "Tryout berhasil dihapus" };
		},

		async listAccessCodes(input: ListAccessCodeInput) {
			return await accessCodes.listAccessCodes(input.id);
		},

		async createAccessCode(input: CreateAccessCodeInput) {
			const existingTryout = await admin.findTryoutId(input.id);
			if (!existingTryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			if (input.maxUses !== undefined && input.maxUses <= 0) {
				throw new DomainError("BAD_REQUEST", "Maksimal penggunaan harus lebih dari 0");
			}

			const plainCode = (input.code?.trim() || generateAccessCode()).toUpperCase();
			const codeHash = hashAccessCode(plainCode);

			const duplicate = await accessCodes.findAccessCode(input.id, codeHash);
			if (duplicate) throw new DomainError("BAD_REQUEST", "Kode akses sudah ada untuk tryout ini");

			const created = await accessCodes.insertAccessCode({
				tryoutId: input.id,
				codeHash,
				codePreview: plainCode,
				label: input.label?.trim() || null,
				expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
				maxUses: input.maxUses ?? null,
			});
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat kode akses");

			return {
				...created,
				code: plainCode,
			};
		},

		async updateAccessCodeStatus(input: UpdateAccessCodeStatusInput) {
			const updated = await accessCodes.updateAccessCodeStatus(input.id, input.accessCodeId, input.isActive);
			if (!updated) throw new DomainError("NOT_FOUND", "Kode akses tidak ditemukan");
			return updated;
		},

		async listAttempts(input: PaginatedByTryoutInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);

			const rows = await admin.listAttemptsWithUsers(input.id, {
				limit,
				backward: isBackward,
				cursorId,
			});

			const mappedRows = rows.map((row) => ({
				id: row.attempt.id,
				attempt: { ...row.attempt, score: row.attempt.score, rank: null },
				user: row.user,
			}));

			const { items: pagedItems, pageInfo } = buildIdCursorPage(mappedRows, limit, isBackward, hasCursor);
			const attemptIds = pagedItems.map((row) => row.id);
			const subtestAttemptsByAttemptId = new Map<number, { subtestId: number; score: number | null }[]>();
			const rankByAttemptId = new Map<number, number>();

			if (attemptIds.length > 0) {
				const [subtestAttempts, attemptRanks] = await Promise.all([
					admin.listSubtestAttemptScores(attemptIds),
					admin.listAttemptRanks(input.id, attemptIds),
				]);
				for (const subtestAttempt of subtestAttempts) {
					const attempts = subtestAttemptsByAttemptId.get(subtestAttempt.tryoutAttemptId) ?? [];
					attempts.push({
						subtestId: subtestAttempt.subtestId,
						score: subtestAttempt.score,
					});
					subtestAttemptsByAttemptId.set(subtestAttempt.tryoutAttemptId, attempts);
				}
				for (const attemptRank of attemptRanks) {
					rankByAttemptId.set(attemptRank.attemptId, attemptRank.rank);
				}
			}

			const items = pagedItems.map((row) => ({
				...row,
				attempt: {
					...row.attempt,
					rank: rankByAttemptId.get(row.id) ?? null,
				},
				subtestAttempts: subtestAttemptsByAttemptId.get(row.id) ?? [],
			}));

			return { items, pageInfo };
		},

		async exportAttempts(input: { id: number; includeRetakes?: boolean }) {
			const tryoutData = await admin.findTryoutById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const [subtests, attempts] = await Promise.all([
				admin.listSubtestsForTryout(input.id),
				admin.listExportAttempts(input.id, input.includeRetakes ?? false),
			]);
			const scores =
				attempts.length > 0 ? await admin.listExportSubtestScores(attempts.map((attempt) => attempt.id)) : [];
			const scoresByAttemptId = new Map<number, (typeof scores)[number][]>();

			for (const score of scores) {
				const attemptScores = scoresByAttemptId.get(score.tryoutAttemptId) ?? [];
				attemptScores.push(score);
				scoresByAttemptId.set(score.tryoutAttemptId, attemptScores);
			}

			return {
				tryout: {
					id: tryoutData.id,
					title: tryoutData.title,
					category: tryoutData.category,
				},
				subtests: subtests.map((subtest) => ({ id: subtest.id, name: subtest.name, order: subtest.order })),
				rows: attempts.map((attempt) => ({
					attemptId: attempt.id,
					attemptNumber: attempt.attemptNumber,
					rank: attempt.rank,
					userId: attempt.userId,
					userName: attempt.userName,
					userEmail: attempt.userEmail,
					targetUniversityName: attempt.targetUniversityName,
					targetStudyProgramName: attempt.targetStudyProgramName,
					status: attempt.status,
					startedAt: attempt.startedAt,
					completedAt: attempt.completedAt,
					totalScore: attempt.score,
					subtestScores: (scoresByAttemptId.get(attempt.id) ?? []).map((score) => ({
						subtestId: score.subtestId,
						score: score.score,
						correctCount: score.correctCount,
						questionCount: score.questionCount,
					})),
				})),
			};
		},

		async findSubtest(input: { id: number }) {
			const subtest = await admin.findSubtestById(input.id);
			if (!subtest) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			return subtest;
		},

		async createSubtest(input: CreateSubtestInput) {
			const tryoutExists = await admin.findTryoutId(input.tryoutId);
			if (!tryoutExists) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const maxOrder = await admin.maxSubtestOrder(input.tryoutId);
			const nextOrder = (maxOrder ?? 0) + 1;

			const created = await admin.insertSubtest({
				tryoutId: input.tryoutId,
				name: input.name,
				description: input.description ?? null,
				duration: input.duration ?? 0,
				questionOrder: input.questionOrder ?? "sequential",
				order: nextOrder,
			});
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat subtest");

			return {
				message: "Subtest berhasil dibuat",
				id: created.id,
			};
		},

		async updateSubtest(input: UpdateSubtestInput) {
			const updateData = {
				...pickDefined({
					name: input.name,
					description: input.description !== undefined ? (input.description ?? null) : undefined,
					duration: input.duration,
					questionOrder: input.questionOrder,
					scoringMap: input.scoringMap,
				}),
				updatedAt: new Date(),
			};

			await withTransaction(async ({ admin: txAdmin, scoring: txScoring }) => {
				const existing = await txAdmin.findSubtestById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const updated = await txAdmin.updateSubtest(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				if (input.scoringMap !== undefined && !areScoringMapsEqual(existing.scoringMap, input.scoringMap)) {
					const parentTryout = await txAdmin.findTryoutById(existing.tryoutId);
					if (parentTryout && !isTkaCategory(parentTryout.category)) {
						await txScoring.recalculateForTryouts([existing.tryoutId]);
					}
				}
			});

			return { message: "Subtest berhasil diperbarui" };
		},

		async removeSubtest(input: { id: number }) {
			await withTransaction(async ({ admin: txAdmin, scoring: txScoring }) => {
				const tryoutId = await txScoring.findTryoutIdBySubtestId(input.id);
				const removed = await txAdmin.deleteSubtest(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const affectedTryoutId = tryoutId ?? removed.tryoutId;
				await txScoring.recalculateForTryouts([affectedTryoutId]);
			});
			return { message: "Subtest berhasil dihapus" };
		},

		async listSubtestQuestions(input: BySubtestInput) {
			const questionsData = await subtestQuestions.listSubtestQuestions(input.subtestId);
			return {
				questions: questionsData.map((q) => ({
					...q,
					question: {
						...q.question,
						content: readTiptapContent(q.question.contentJson, q.question.content),
					},
				})),
			};
		},

		async addQuestionToSubtest(input: AddQuestionInput) {
			await withTransaction(async ({ subtestQuestions: txSubtestQuestions, scoring: txScoring }) => {
				let nextOrder = input.order;
				if (nextOrder === undefined) {
					const maxOrder = await txSubtestQuestions.maxQuestionOrder(input.subtestId);
					nextOrder = (maxOrder ?? 0) + 1;
				}

				const existing = await txSubtestQuestions.findSubtestQuestion(input.subtestId, input.questionId);
				if (existing) throw new DomainError("BAD_REQUEST", "Question sudah ada di subtest ini");

				const tryoutId = await txScoring.findTryoutIdBySubtestId(input.subtestId);
				await txSubtestQuestions.insertSubtestQuestions([
					{ subtestId: input.subtestId, questionId: input.questionId, order: nextOrder },
				]);

				if (tryoutId !== undefined) {
					await txScoring.recalculateForTryouts([tryoutId]);
				}
			});

			return { message: "Question berhasil ditambahkan ke subtest" };
		},

		async bulkAddQuestionsToSubtest(input: BulkQuestionsInput) {
			if (!input.questionIds || input.questionIds.length === 0) {
				throw new DomainError("BAD_REQUEST", "Question IDs tidak boleh kosong");
			}

			const addedCount = await withTransaction(async ({ subtestQuestions: txSubtestQuestions, scoring: txScoring }) => {
				const existingQuestions = await txSubtestQuestions.listSubtestQuestionIds(input.subtestId);
				const existingIds = existingQuestions.map((q) => q.questionId);
				const newQuestionIds = input.questionIds.filter((id) => !existingIds.includes(id));

				if (newQuestionIds.length === 0) {
					throw new DomainError("BAD_REQUEST", "Semua question sudah ada di subtest ini");
				}

				const maxOrder = await txSubtestQuestions.maxQuestionOrder(input.subtestId);
				const startOrder = (maxOrder ?? 0) + 1;
				const tryoutId = await txScoring.findTryoutIdBySubtestId(input.subtestId);

				await txSubtestQuestions.insertSubtestQuestions(
					newQuestionIds.map((questionId, index) => ({
						subtestId: input.subtestId,
						questionId,
						order: startOrder + index,
					})),
				);

				if (tryoutId !== undefined) {
					await txScoring.recalculateForTryouts([tryoutId]);
				}

				return newQuestionIds.length;
			});

			return {
				message: "Questions berhasil ditambahkan ke subtest",
				addedCount,
			};
		},

		async bulkRemoveQuestionsFromSubtest(input: BulkQuestionsInput) {
			if (!input.questionIds || input.questionIds.length === 0) {
				throw new DomainError("BAD_REQUEST", "Question IDs tidak boleh kosong");
			}

			const removedCount = await withTransaction(
				async ({ subtestQuestions: txSubtestQuestions, scoring: txScoring }) => {
					const tryoutId = await txScoring.findTryoutIdBySubtestId(input.subtestId);
					const removed = await txSubtestQuestions.deleteSubtestQuestions(input.subtestId, input.questionIds);
					if (removed.length > 0 && tryoutId !== undefined) {
						await txScoring.recalculateForTryouts([tryoutId]);
					}
					return removed.length;
				},
			);

			return {
				message: "Questions berhasil dihapus dari subtest",
				removedCount,
			};
		},

		async updateSubtestQuestionOrder(input: { id: number; order: number }) {
			const updated = await subtestQuestions.updateSubtestQuestionOrder(input.id, input.order);
			if (updated.length === 0) throw new DomainError("NOT_FOUND", "Question di subtest tidak ditemukan");
			return { message: "Urutan question berhasil diperbarui" };
		},

		async removeQuestionFromSubtest(input: { subtestId: number; questionId: number }) {
			await withTransaction(async ({ subtestQuestions: txSubtestQuestions, scoring: txScoring }) => {
				const tryoutId = await txScoring.findTryoutIdBySubtestId(input.subtestId);
				const removed = await txSubtestQuestions.deleteSubtestQuestions(input.subtestId, [input.questionId]);
				if (removed.length === 0) throw new DomainError("NOT_FOUND", "Question di subtest tidak ditemukan");
				if (tryoutId !== undefined) {
					await txScoring.recalculateForTryouts([tryoutId]);
				}
			});
			return { message: "Question berhasil dihapus dari subtest" };
		},
	};
}

export const tryoutAdminService = createTryoutAdminService({
	admin: createTryoutAdminRepository(db),
	accessCodes: createAccessCodeRepository(db),
	subtestQuestions: createSubtestQuestionRepository(db),
	scoring: createScoringRepository(db),
	withTransaction: runAdminTransaction,
});
