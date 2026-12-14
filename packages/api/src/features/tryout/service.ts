import type { QuestionType, TryoutCategory, TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { readTiptapContent } from "@/lib/content-utils";
import { DomainError, withErrorFallback } from "@/lib/domain-error";
import {
	buildDateIdCursorPage,
	buildIdCursorPage,
	buildRankingCursorPage,
	decodeDateIdPage,
	decodeIdPage,
	decodeRankingPage,
} from "@/lib/pagination/cursor";
import { pickDefined } from "@/lib/utils";
import {
	availabilityOf,
	calcTotalScore,
	calcTryoutMaxScore,
	computeOverallDeadline,
	flattenReviewQuestions,
	flattenTryoutQuestions,
	generateAccessCode,
	getScoreFromMap,
	hashAccessCode,
	isTkaCategory,
	planMissingSubtestsForFinalization,
	planStartSubtest,
	planSubmitSubtest,
	reconcileTimeline,
	scoreComplexChoice,
	scoreEssay,
	scoreMultipleChoice,
	type SubtestScoreResult,
	type TimelineMutation,
	type TimelinePhase,
	type TryoutScoreResult,
} from "./domain";
import {
	type AccessCodeRepository,
	type AnswerFields,
	type AttemptWithSubtestAttempts,
	createAccessCodeRepository,
	createScoringRepository,
	createSubtestQuestionRepository,
	createTryoutAdminRepository,
	createTryoutRepository,
	runAdminTransaction,
	runInTransaction,
	type ScoringRepository,
	type SubmissionAttempt,
	type SubtestAttemptInsert,
	type SubtestQuestionRepository,
	type TryoutAdminRepository,
	type TryoutAdminTransaction,
	type TryoutRepository,
	type TryoutTransaction,
} from "./repository";

export type AdminScoringRepository = Pick<ScoringRepository, "getTryoutIdBySubtestId" | "recalculateTryoutScores">;

export type TryoutAdminServiceDependencies = {
	tryoutAdminRepository: Omit<TryoutAdminRepository, "getRecentTryoutsWithCounts">;
	accessCodeRepository: AccessCodeRepository;
	subtestQuestionRepository: SubtestQuestionRepository;
	scoringRepository?: AdminScoringRepository;
	withTransaction?: <T>(
		fn: (
			tx: TryoutAdminTransaction<Omit<TryoutAdminRepository, "getRecentTryoutsWithCounts">, SubtestQuestionRepository>,
		) => Promise<T>,
	) => Promise<T>;
};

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
	getTryoutIdBySubtestId: async () => undefined,
	recalculateTryoutScores: async () => {},
};

function areScoringMapsEqual(
	left: Record<string, number> | null | undefined,
	right: Record<string, number> | null | undefined,
) {
	if (!left && !right) return true;
	if (!left || !right) return false;
	const aKeys = Object.keys(left);
	const bKeys = Object.keys(right);
	if (aKeys.length !== bKeys.length) return false;
	return aKeys.every((key) => left[key] === right[key]);
}

export function createTryoutAdminService({
	tryoutAdminRepository,
	accessCodeRepository,
	subtestQuestionRepository,
	scoringRepository = noopAdminScoring,
	withTransaction = (fn) => fn({ tryoutAdminRepository, subtestQuestionRepository, scoringRepository }),
}: TryoutAdminServiceDependencies) {
	return {
		async createTryout(input: CreateTryoutInput) {
			const created = await tryoutAdminRepository.createTryout({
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

		async getTryouts(input: ListTryoutInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);
			const newestFirst = input.sort !== "terlama";

			const [rows, totalCount] = await Promise.all([
				tryoutAdminRepository.getTryoutsForAdmin({
					limit,
					backward: isBackward,
					cursorId,
					search: input.search,
					category: input.category,
					status: input.status,
					newestFirst,
				}),
				tryoutAdminRepository.countTryoutsForAdmin({
					search: input.search,
					category: input.category,
					status: input.status,
				}),
			]);

			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);

			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async getTryout(input: { id: number }) {
			const tryoutData = await tryoutAdminRepository.getTryoutById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const subtestsData = await tryoutAdminRepository.getSubtestsByTryoutId(input.id);

			return {
				tryout: tryoutData,
				subtests: subtestsData,
			};
		},

		async updateTryout(input: UpdateTryoutInput) {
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

			await withTransaction(async ({ tryoutAdminRepository: txAdmin, scoringRepository: txScoring }) => {
				const existing = await txAdmin.getTryoutById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				const updated = await txAdmin.updateTryout(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				if (input.category !== undefined && isTkaCategory(existing.category) !== isTkaCategory(input.category)) {
					await txScoring.recalculateTryoutScores([input.id]);
				}
			});

			return { message: "Tryout berhasil diperbarui" };
		},

		async removeTryout(input: { id: number }) {
			const removed = await tryoutAdminRepository.deleteTryout(input.id);
			if (!removed) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			return { message: "Tryout berhasil dihapus" };
		},

		async getAccessCodes(input: ListAccessCodeInput) {
			return await accessCodeRepository.getAccessCodesByTryoutId(input.id);
		},

		async createAccessCode(input: CreateAccessCodeInput) {
			const existingTryout = await tryoutAdminRepository.getTryoutIdById(input.id);
			if (!existingTryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			if (input.maxUses !== undefined && input.maxUses <= 0) {
				throw new DomainError("BAD_REQUEST", "Maksimal penggunaan harus lebih dari 0");
			}

			const plainCode = (input.code?.trim() || generateAccessCode()).toUpperCase();
			const codeHash = hashAccessCode(plainCode);

			const duplicate = await accessCodeRepository.getAccessCodeByTryoutIdAndCodeHash(input.id, codeHash);
			if (duplicate) throw new DomainError("BAD_REQUEST", "Kode akses sudah ada untuk tryout ini");

			const created = await accessCodeRepository.createAccessCode({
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
			const updated = await accessCodeRepository.updateAccessCodeStatus(input.id, input.accessCodeId, input.isActive);
			if (!updated) throw new DomainError("NOT_FOUND", "Kode akses tidak ditemukan");
			return updated;
		},

		async getAttempts(input: PaginatedByTryoutInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);

			const rows = await tryoutAdminRepository.getAttemptsWithUsersByTryoutId(input.id, {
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
					tryoutAdminRepository.getSubtestAttemptScoresByAttemptIds(attemptIds),
					tryoutAdminRepository.getAttemptRanksByTryoutId(input.id, attemptIds),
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
			const tryoutData = await tryoutAdminRepository.getTryoutById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const [subtests, attempts] = await Promise.all([
				tryoutAdminRepository.getSubtestsByTryoutId(input.id),
				tryoutAdminRepository.getExportAttemptsByTryoutId(input.id, input.includeRetakes ?? false),
			]);
			const scores =
				attempts.length > 0
					? await tryoutAdminRepository.getExportSubtestScoresByAttemptIds(attempts.map((attempt) => attempt.id))
					: [];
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

		async getSubtest(input: { id: number }) {
			const subtest = await tryoutAdminRepository.getSubtestById(input.id);
			if (!subtest) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			return subtest;
		},

		async createSubtest(input: CreateSubtestInput) {
			const tryoutExists = await tryoutAdminRepository.getTryoutIdById(input.tryoutId);
			if (!tryoutExists) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const maxOrder = await tryoutAdminRepository.getMaxSubtestOrderByTryoutId(input.tryoutId);
			const nextOrder = (maxOrder ?? 0) + 1;

			const created = await tryoutAdminRepository.createSubtest({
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

			await withTransaction(async ({ tryoutAdminRepository: txAdmin, scoringRepository: txScoring }) => {
				const existing = await txAdmin.getSubtestById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const updated = await txAdmin.updateSubtest(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				if (input.scoringMap !== undefined && !areScoringMapsEqual(existing.scoringMap, input.scoringMap)) {
					const parentTryout = await txAdmin.getTryoutById(existing.tryoutId);
					if (parentTryout && !isTkaCategory(parentTryout.category)) {
						await txScoring.recalculateTryoutScores([existing.tryoutId]);
					}
				}
			});

			return { message: "Subtest berhasil diperbarui" };
		},

		async removeSubtest(input: { id: number }) {
			await withTransaction(async ({ tryoutAdminRepository: txAdmin, scoringRepository: txScoring }) => {
				const tryoutId = await txScoring.getTryoutIdBySubtestId(input.id);
				const removed = await txAdmin.deleteSubtest(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const affectedTryoutId = tryoutId ?? removed.tryoutId;
				await txScoring.recalculateTryoutScores([affectedTryoutId]);
			});
			return { message: "Subtest berhasil dihapus" };
		},

		async getSubtestQuestions(input: BySubtestInput) {
			const questionsData = await subtestQuestionRepository.getSubtestQuestionsBySubtestId(input.subtestId);
			return {
				questions: questionsData.map((question) => ({
					...question,
					question: {
						...question.question,
						content: readTiptapContent(question.question.contentJson, question.question.content),
					},
				})),
			};
		},

		async addQuestionToSubtest(input: AddQuestionInput) {
			await withTransaction(async ({ subtestQuestionRepository: txSubtestQuestions, scoringRepository: txScoring }) => {
				let nextOrder = input.order;
				if (nextOrder === undefined) {
					const maxOrder = await txSubtestQuestions.getMaxSubtestQuestionOrderBySubtestId(input.subtestId);
					nextOrder = (maxOrder ?? 0) + 1;
				}

				const existing = await txSubtestQuestions.getSubtestQuestionBySubtestIdAndQuestionId(
					input.subtestId,
					input.questionId,
				);
				if (existing) throw new DomainError("BAD_REQUEST", "Question sudah ada di subtest ini");

				const tryoutId = await txScoring.getTryoutIdBySubtestId(input.subtestId);
				await txSubtestQuestions.createSubtestQuestions([
					{ subtestId: input.subtestId, questionId: input.questionId, order: nextOrder },
				]);

				if (tryoutId !== undefined) {
					await txScoring.recalculateTryoutScores([tryoutId]);
				}
			});

			return { message: "Question berhasil ditambahkan ke subtest" };
		},

		async bulkAddQuestionsToSubtest(input: BulkQuestionsInput) {
			if (!input.questionIds || input.questionIds.length === 0) {
				throw new DomainError("BAD_REQUEST", "Question IDs tidak boleh kosong");
			}

			const addedCount = await withTransaction(
				async ({ subtestQuestionRepository: txSubtestQuestions, scoringRepository: txScoring }) => {
					const existingQuestions = await txSubtestQuestions.getSubtestQuestionIdsBySubtestId(input.subtestId);
					const existingIds = existingQuestions.map((question) => question.questionId);
					const newQuestionIds = input.questionIds.filter((id) => !existingIds.includes(id));

					if (newQuestionIds.length === 0) {
						throw new DomainError("BAD_REQUEST", "Semua question sudah ada di subtest ini");
					}

					const maxOrder = await txSubtestQuestions.getMaxSubtestQuestionOrderBySubtestId(input.subtestId);
					const startOrder = (maxOrder ?? 0) + 1;
					const tryoutId = await txScoring.getTryoutIdBySubtestId(input.subtestId);

					await txSubtestQuestions.createSubtestQuestions(
						newQuestionIds.map((questionId, index) => ({
							subtestId: input.subtestId,
							questionId,
							order: startOrder + index,
						})),
					);

					if (tryoutId !== undefined) {
						await txScoring.recalculateTryoutScores([tryoutId]);
					}

					return newQuestionIds.length;
				},
			);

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
				async ({ subtestQuestionRepository: txSubtestQuestions, scoringRepository: txScoring }) => {
					const tryoutId = await txScoring.getTryoutIdBySubtestId(input.subtestId);
					const removed = await txSubtestQuestions.deleteSubtestQuestions(input.subtestId, input.questionIds);
					if (removed.length > 0 && tryoutId !== undefined) {
						await txScoring.recalculateTryoutScores([tryoutId]);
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
			const updated = await subtestQuestionRepository.updateSubtestQuestionOrder(input.id, input.order);
			if (updated.length === 0) throw new DomainError("NOT_FOUND", "Question di subtest tidak ditemukan");
			return { message: "Urutan question berhasil diperbarui" };
		},

		async removeQuestionFromSubtest(input: { subtestId: number; questionId: number }) {
			await withTransaction(async ({ subtestQuestionRepository: txSubtestQuestions, scoringRepository: txScoring }) => {
				const tryoutId = await txScoring.getTryoutIdBySubtestId(input.subtestId);
				const removed = await txSubtestQuestions.deleteSubtestQuestions(input.subtestId, [input.questionId]);
				if (removed.length === 0) throw new DomainError("NOT_FOUND", "Question di subtest tidak ditemukan");
				if (tryoutId !== undefined) {
					await txScoring.recalculateTryoutScores([tryoutId]);
				}
			});
			return { message: "Question berhasil dihapus dari subtest" };
		},
	};
}

export const tryoutAdminService = createTryoutAdminService({
	tryoutAdminRepository: createTryoutAdminRepository(db),
	accessCodeRepository: createAccessCodeRepository(db),
	subtestQuestionRepository: createSubtestQuestionRepository(db),
	scoringRepository: createScoringRepository(db),
	withTransaction: runAdminTransaction,
});

export type ReadRepository = Pick<
	TryoutRepository,
	| "getTryoutById"
	| "getPublishedTryoutWithSubtestsById"
	| "getPublishedTryoutPreviewById"
	| "getAttemptByTryoutIdAndUserId"
	| "getAttemptWithSubtestAttemptsByTryoutIdAndUserId"
	| "getTryoutsForMember"
	| "getActiveAttemptsByUserId"
	| "getFeaturedTryoutByUserId"
	| "getAttemptHistoryByUserId"
	| "getFinishedAttemptResultByIdAndUserId"
	| "getFinishedAttemptsByTryoutIdAndUserId"
	| "getAttemptForReviewByIdAndUserId"
	| "getSubtestNameById"
	| "getActiveSubtestQuestionsBySubtestIdAndAttemptId"
	| "getReviewSubtestQuestionsBySubtestIdAndAttemptId"
	| "getRankingsByTryoutId"
	| "getRankingByTryoutIdAndUserId"
>;

export type TryoutReadServiceDependencies = {
	tryoutRepository: ReadRepository;
	scoringRepository: Pick<
		ScoringRepository,
		"getSubtestScoringInputsByTryoutIds" | "getExportSubtestScoresByAttemptIds"
	>;
	reconcileFindAttempt: (
		tryoutId: number,
		userId: string,
		now: Date,
	) => Promise<{ attempt: AttemptWithSubtestAttempts | undefined; phase: TimelinePhase }>;
};

export function createTryoutReadService({
	tryoutRepository,
	reconcileFindAttempt,
	scoringRepository,
}: TryoutReadServiceDependencies) {
	return {
		async getTryouts(
			input:
				| {
						limit?: number;
						after?: string;
						before?: string;
						level?: "utbk" | "tka";
						category?: TryoutCategory;
				  }
				| undefined,
			caller: Session["user"],
		) {
			const now = new Date();
			const { limit, backward: isBackward, cursorDateId, hasCursor } = decodeDateIdPage(input);

			const rows = await tryoutRepository.getTryoutsForMember({
				userId: caller.id,
				limit,
				backward: isBackward,
				cursorStartsAt: cursorDateId ?? null,
				level: input?.level,
				category: input?.category,
			});

			const { items, pageInfo } = buildDateIdCursorPage(rows, limit, isBackward, hasCursor);

			return {
				items: items.map((tryout) => ({
					...tryout,
					isOpen: availabilityOf(tryout, now) === "open",
				})),
				pageInfo,
			};
		},

		async getActiveAttempts(caller: Session["user"]) {
			const now = new Date();
			const rows = await tryoutRepository.getActiveAttemptsByUserId(caller.id, now);
			return rows.flatMap((row) => {
				if (row.tryout?.status !== "published") return [];
				const tryoutData = row.tryout;
				const completedSubtestIds = new Set(
					row.subtestAttempts
						.filter((sa) => sa.status === "finished" || (sa.status === "ongoing" && sa.deadline && sa.deadline <= now))
						.map((sa) => sa.subtestId),
				);
				const ongoing = row.subtestAttempts.find(
					(sa) => sa.status === "ongoing" && (!sa.deadline || sa.deadline > now),
				);
				const activeSubtest = ongoing
					? tryoutData.subtests.find((subtest) => subtest.id === ongoing.subtestId)
					: tryoutData.subtests.find((subtest) => !completedSubtestIds.has(subtest.id));

				return [
					{
						id: tryoutData.id,
						attemptId: row.id,
						attemptNumber: row.attemptNumber,
						title: tryoutData.title,
						category: tryoutData.category,
						totalSubtests: tryoutData.subtests.length,
						completedSubtests: completedSubtestIds.size,
						activeSubtestName: activeSubtest?.name ?? null,
						activeDeadline: ongoing ? ongoing.deadline : null,
						breakDeadline: ongoing ? null : (row.breakEndsAt ?? null),
					},
				];
			});
		},

		async getFeaturedTryout(caller: Session["user"]) {
			const data = await tryoutRepository.getFeaturedTryoutByUserId(caller.id);
			if (!data) throw new DomainError("NOT_FOUND", "Gagal menemukan paket Tryout!");

			let status: "finished" | "not_started" | "ongoing" = "not_started";
			if (data.startedAt) status = "ongoing";
			if (data.completedAt) status = "finished";

			return { ...data, status };
		},

		async getTryoutPreview(input: { id: number }, caller: Session["user"]) {
			const [tryoutData, attempt] = await Promise.all([
				tryoutRepository.getPublishedTryoutPreviewById(input.id),
				tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");

			const visibleAttempt = attempt && !attempt.isRevoked ? attempt : null;
			return {
				...tryoutData,
				isOpen: availabilityOf(tryoutData, new Date()) === "open",
				attemptId: visibleAttempt?.id ?? null,
				attemptNumber: visibleAttempt?.attemptNumber ?? null,
				attemptStatus: visibleAttempt?.status ?? null,
			};
		},

		async getTryout(input: { id: number }, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				tryoutRepository.getPublishedTryoutWithSubtestsById(input.id),
				tryoutRepository.getAttemptWithSubtestAttemptsByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");
			if (!initialAttempt || initialAttempt.isRevoked) {
				throw new DomainError("UNAUTHORIZED", "Gagal menemukan pengerjaan tryout.");
			}

			const now = new Date();
			const initialReconciled = reconcileTimeline(toTimelineInput(initialAttempt, tryoutData.subtests), now);
			const reconciled =
				initialReconciled.mutations.length > 0 ? await reconcileFindAttempt(input.id, caller.id, now) : null;
			const attempt = reconciled ? reconciled.attempt : initialAttempt;
			if (!attempt || attempt.isRevoked) {
				throw new DomainError("UNAUTHORIZED", "Gagal menemukan pengerjaan tryout.");
			}
			const phase = reconciled ? reconciled.phase : initialReconciled.phase;

			const mappedSubtests = tryoutData.subtests.map((subtest) => ({
				...subtest,
				questionCount: subtest.questionCount ?? 0,
			}));
			const baseTryoutData = { ...tryoutData, subtests: mappedSubtests };

			if (phase.phase === "finished") {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: null,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: mappedSubtests.length,
					completedSubtests: mappedSubtests.length,
				};
			}

			const completedSubtestIds = new Set(
				attempt.subtestAttempts.filter((sa) => sa.status === "finished").map((sa) => sa.subtestId),
			);
			const targetSubtestId = phase.phase === "break" ? phase.nextSubtestId : phase.subtestId;
			const currentSubtest = mappedSubtests.find((subtest) => subtest.id === targetSubtestId);

			if (!currentSubtest) {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: phase.phase === "break" ? phase.breakEndsAt : null,
					autoSubmittedSubtestId: phase.phase === "break" ? phase.autoSubmittedSubtestId : null,
					totalSubtests: mappedSubtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			if (phase.phase === "break") {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: {
						...currentSubtest,
						questions: [],
						deadline: null,
						status: "not_started" as const,
					},
					overallDeadline: attempt.deadline,
					breakDeadline: phase.breakEndsAt,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: mappedSubtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			const rows = await tryoutRepository.getActiveSubtestQuestionsBySubtestIdAndAttemptId(
				currentSubtest.id,
				attempt.id,
			);
			const questions = flattenTryoutQuestions(rows);

			return {
				...baseTryoutData,
				attempt: attempt,
				currentSubtest: {
					...currentSubtest,
					questions,
					deadline: phase.deadline,
					status: "ongoing" as const,
				},
				overallDeadline: attempt.deadline,
				breakDeadline: null,
				autoSubmittedSubtestId: null,
				totalSubtests: mappedSubtests.length,
				completedSubtests: completedSubtestIds.size,
			};
		},

		async getAttemptHistory(caller: Session["user"]) {
			const attempts = await tryoutRepository.getAttemptHistoryByUserId(caller.id);
			if (attempts.length === 0) return [];
			const scoringInputs = await scoringRepository.getSubtestScoringInputsByTryoutIds(
				attempts.map((attempt) => attempt.tryout.id),
			);
			const inputsByTryout = new Map<number, typeof scoringInputs>();
			for (const input of scoringInputs) {
				const list = inputsByTryout.get(input.tryoutId);
				if (list) list.push(input);
				else inputsByTryout.set(input.tryoutId, [input]);
			}
			return attempts.map((attempt) => ({
				...attempt,
				maxScore: calcTryoutMaxScore(inputsByTryout.get(attempt.tryout.id) ?? [], attempt.tryout.category),
			}));
		},

		async getAttemptResult(input: { attemptId: number }, caller: Session["user"]) {
			const attempt = await tryoutRepository.getFinishedAttemptResultByIdAndUserId(input.attemptId, caller.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Gagal menemukan pengerjaan tryout.");

			const [scoringInputs, subtestScoreRows, userAttempts] = await Promise.all([
				scoringRepository.getSubtestScoringInputsByTryoutIds([attempt.tryout.id]),
				scoringRepository.getExportSubtestScoresByAttemptIds([attempt.id]),
				tryoutRepository.getFinishedAttemptsByTryoutIdAndUserId(attempt.tryout.id, caller.id),
			]);
			const countsBySubtestId = new Map(
				subtestScoreRows.map((row) => [
					row.subtestId,
					{ correctCount: row.correctCount, questionCount: row.questionCount },
				]),
			);

			return {
				...attempt,
				isRetake: attempt.attemptNumber > 1,
				maxScore: calcTryoutMaxScore(scoringInputs, attempt.tryout.category),
				subtestAttempts: attempt.subtestAttempts.map((sa) => {
					const counts = countsBySubtestId.get(sa.subtestId);
					return {
						...sa,
						correctCount: counts?.correctCount ?? 0,
						questionCount: counts?.questionCount ?? 0,
					};
				}),
				allAttempts: userAttempts.map((attempt) => ({
					id: attempt.id,
					attemptNumber: attempt.attemptNumber,
					score: attempt.score,
					status: attempt.status,
					completedAt: attempt.completedAt,
				})),
			};
		},

		async getRankings(
			input: { id: number; limit?: number; after?: string; before?: string; search?: string; universityId?: number },
			caller: Session["user"],
		) {
			const tryoutData = await tryoutRepository.getTryoutById(input.id);
			if (!tryoutData || tryoutData.status === "draft") {
				throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			}

			const myRankRow = await tryoutRepository.getRankingByTryoutIdAndUserId(input.id, caller.id);
			if (!myRankRow) {
				return {
					items: [],
					myRank: null,
					pageInfo: {
						hasNextPage: false,
						hasPreviousPage: false,
						startCursor: null,
						endCursor: null,
					},
				};
			}

			const { limit, backward: isBackward, cursorRanking, hasCursor } = decodeRankingPage(input);
			const search = input.search?.trim() || undefined;

			const rows = await tryoutRepository.getRankingsByTryoutId({
				tryoutId: input.id,
				limit,
				backward: isBackward,
				cursor: cursorRanking,
				search,
				universityId: input.universityId,
			});

			const { items, pageInfo } = buildRankingCursorPage(rows, limit, isBackward, hasCursor);

			return {
				items: items.map((row) => ({
					rank: row.rank,
					userId: row.userId,
					name: row.name,
					targetUniversityName: row.targetUniversityName,
					targetStudyProgramName: row.targetStudyProgramName,
					score: Number(row.score),
				})),
				myRank: {
					rank: myRankRow.rank,
					score: Number(myRankRow.score),
					totalParticipants: myRankRow.totalParticipants,
					percentile: Math.ceil(((myRankRow.countStrictlyHigher + 1) / myRankRow.totalParticipants) * 100),
				},
				pageInfo,
			};
		},

		async getAttemptReview(input: { attemptId: number; subtestId: number }, caller: Session["user"]) {
			const attempt = await tryoutRepository.getAttemptForReviewByIdAndUserId(input.attemptId, caller.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Gagal menemukan pengerjaan tryout.");

			const subtestAttempt = attempt.subtestAttempts.find((sa) => sa.subtestId === input.subtestId);
			if (subtestAttempt?.status !== "finished") {
				throw new DomainError("BAD_REQUEST", "Subtest belum selesai atau tidak ditemukan.");
			}

			const [rows, subtestData] = await Promise.all([
				tryoutRepository.getReviewSubtestQuestionsBySubtestIdAndAttemptId(input.subtestId, attempt.id),
				tryoutRepository.getSubtestNameById(input.subtestId),
			]);
			if (!subtestData) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			const questions = flattenReviewQuestions(rows);

			return {
				tryout: attempt.tryout ?? { id: 0, title: "", category: "utbk" as const },
				attemptNumber: attempt.attemptNumber,
				isRetake: attempt.attemptNumber > 1,
				subtest: subtestData,
				questions,
			};
		},
	};
}

export const tryoutReadService = createTryoutReadService({
	tryoutRepository: createTryoutRepository(db),
	scoringRepository: createScoringRepository(db),
	reconcileFindAttempt: (tryoutId, userId, now) => submitService.reconcileFindAttempt(tryoutId, userId, now),
});

export type StartTryoutRepository = Pick<
	TryoutRepository,
	| "getPublishedTryoutWithSubtestsById"
	| "getAttemptByTryoutIdAndUserId"
	| "lockAttemptByTryoutIdAndUserIdForUpdate"
	| "createAttempt"
	| "createSubtestAttempt"
>;

export type StartTryoutServiceDependencies = {
	tryoutRepository: StartTryoutRepository;
	withTransaction: <T>(
		fn: (tx: Omit<TryoutTransaction<StartTryoutRepository>, "scoringRepository">) => Promise<T>,
	) => Promise<T>;
	reconcileFindAttempt?: (tryoutId: number, userId: string, now: Date) => Promise<unknown>;
};

export type StartTryoutInput = {
	id: number;
	imageUrl?: string;
	useCredit?: boolean;
	accessCode?: string;
	retake?: boolean;
};

export function createStartTryoutService({
	tryoutRepository,
	reconcileFindAttempt,
	withTransaction,
}: StartTryoutServiceDependencies) {
	return {
		async startTryout(input: StartTryoutInput, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				tryoutRepository.getPublishedTryoutWithSubtestsById(input.id),
				tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const now = new Date();
			const availability = availabilityOf(tryoutData, now);
			if (availability === "upcoming") throw new DomainError("BAD_REQUEST", "Tryout belum dimulai");
			if (availability === "expired") throw new DomainError("BAD_REQUEST", "Tryout sudah selesai");

			let existingAttempt = initialAttempt;
			if (
				existingAttempt &&
				!existingAttempt.isRevoked &&
				existingAttempt.status === "ongoing" &&
				input.retake &&
				existingAttempt.deadline <= now &&
				reconcileFindAttempt
			) {
				await reconcileFindAttempt(input.id, caller.id, now);
				existingAttempt = await tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id);
			}
			if (!existingAttempt) {
				if (input.retake) {
					throw new DomainError("BAD_REQUEST", "Belum ada pengerjaan tryout yang selesai untuk diulang");
				}
			} else {
				if (existingAttempt.isRevoked) {
					throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
				}
				if (existingAttempt.status !== "finished" || !input.retake) {
					return {
						...existingAttempt,
						score: existingAttempt.score,
					};
				}
			}

			if (tryoutData.subtests.length === 0) {
				throw new DomainError("BAD_REQUEST", "Tryout tidak memiliki subtest");
			}

			const overallDeadline = computeOverallDeadline(
				now,
				tryoutData.subtests.map((subtest) => ({
					id: subtest.id,
					order: subtest.order,
					durationMinutes: subtest.duration,
				})),
			);

			const result = await withTransaction(async ({ tryoutRepository }) => {
				let attemptNumber = 1;
				if (input.retake) {
					const locked = await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(input.id, caller.id);
					if (!locked) {
						throw new DomainError("BAD_REQUEST", "Belum ada pengerjaan tryout yang selesai untuk diulang");
					}
					if (locked.isRevoked) {
						throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					}
					if (locked.status !== "finished") {
						return { created: false as const, attempt: locked };
					}
					attemptNumber = locked.attemptNumber + 1;
				}

				const newAttempt = await tryoutRepository.createAttempt({
					tryoutId: input.id,
					userId: caller.id,
					attemptNumber,
					submittedImageUrl: null,
					deadline: overallDeadline,
					usedCredit: false,
					usedAccessCode: false,
					accessCodeId: null,
				});
				if (!newAttempt) {
					const existing = await tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id);
					if (!existing) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai tryout");
					if (existing.isRevoked) {
						throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					}
					return { created: false as const, attempt: existing };
				}

				const firstSubtest = tryoutData.subtests[0]!;
				await tryoutRepository.createSubtestAttempt({
					tryoutAttemptId: newAttempt.id,
					subtestId: firstSubtest.id,
					deadline: new Date(now.getTime() + firstSubtest.duration * 60_000),
				});

				return { created: true as const, attempt: newAttempt };
			});

			if (!result.created) {
				return {
					...result.attempt,
					score: result.attempt.score,
				};
			}

			return {
				...result.attempt,
				score: result.attempt.score,
				overallDeadline,
			};
		},
	};
}

export const startTryoutService = createStartTryoutService({
	tryoutRepository: createTryoutRepository(db),
	withTransaction: runInTransaction,
	reconcileFindAttempt: (tryoutId, userId, now) => submitService.reconcileFindAttempt(tryoutId, userId, now),
});

export type StartSubtestRepository = Pick<
	TryoutRepository,
	"lockAttemptByTryoutIdAndUserIdForUpdate" | "getAttemptForSubtestStartByTryoutIdAndUserId"
> &
	TimelineMutationRepository;

export type StartSubtestServiceDependencies = {
	tryoutRepository?: StartSubtestRepository;
	withTransaction?: <T>(fn: (tx: TryoutTransaction<StartSubtestRepository, SubmitScoring>) => Promise<T>) => Promise<T>;
};

const INVALID_START_ERRORS = {
	subtest_not_found: ["NOT_FOUND", "Subtest tidak ditemukan"],
	attempt_finished: ["BAD_REQUEST", "Tryout telah berakhir"],
	prerequisite_not_finished: ["BAD_REQUEST", "Selesaikan subtest sebelumnya terlebih dahulu"],
} as const;

export function createStartSubtestService({
	withTransaction = runInTransaction,
}: StartSubtestServiceDependencies = {}) {
	return {
		async startSubtest(tryoutId: number, subtestId: number, userId: string, now = new Date()) {
			return withErrorFallback("Gagal memulai subtest.", () =>
				withTransaction(async (tx) => {
					const { tryoutRepository } = tx;
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubtestStartByTryoutIdAndUserId(tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Anda belum memulai tryout ini");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (!attempt.tryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

					const plan = planStartSubtest(toTimelineInput(attempt, attempt.tryout.subtests), subtestId, now);
					if (plan.kind === "existing") {
						const existing = attempt.subtestAttempts.find((item) => item.subtestId === subtestId);
						if (!existing) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai subtest");
						return { ...existing, score: existing.score };
					}
					if (plan.kind === "invalid") {
						const [code, message] = INVALID_START_ERRORS[plan.reason];
						throw new DomainError(code, message);
					}

					const { insertedSubtests, scores } = await submitService.applyTimelineMutations(
						tx,
						attempt.id,
						plan.mutations,
						{
							category: attempt.tryout.category,
							tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
						},
					);
					const created = insertedSubtests.find((row) => row.subtestId === subtestId);
					if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai subtest");

					const scored = scores?.subtests.find((subtestScore) => subtestScore.subtestId === subtestId)?.score;
					return { ...created, score: scored ?? created.score };
				}),
			);
		},
	};
}

export const startSubtestService = createStartSubtestService({ withTransaction: runInTransaction });

export type ActiveSubtestRepository = Pick<
	TryoutRepository,
	"getOngoingAttemptByTryoutIdAndUserId" | "isQuestionInSubtest" | "upsertAnswer" | "toggleAnswerDoubtful"
>;

export type SaveAnswerInput =
	| { tryoutId: number; questionId: number; answerType: "choice"; selectedChoiceId: number }
	| { tryoutId: number; questionId: number; answerType: "complex"; selectedChoiceIds: number[] }
	| { tryoutId: number; questionId: number; answerType: "essay"; essayAnswer: string };

export function createActiveSubtestService({ tryoutRepository }: { tryoutRepository: ActiveSubtestRepository }) {
	async function require(tryoutId: number, userId: string) {
		const attempt = await tryoutRepository.getOngoingAttemptByTryoutIdAndUserId(tryoutId, userId);
		if (!attempt) throw new DomainError("BAD_REQUEST", "Tidak ada pengerjaan yang aktif");

		const now = new Date();
		if (attempt.breakEndsAt && attempt.breakEndsAt > now) throw new DomainError("BAD_REQUEST", "Subtes belum dimulai");

		const subtest = attempt.subtestAttempts.find((item) => item.status === "ongoing");
		if (!subtest) {
			throw new DomainError(
				"BAD_REQUEST",
				attempt.breakEndsAt !== null ? "Subtes belum dimulai" : "Tidak ada subtest yang aktif",
			);
		}
		if (subtest.deadline && subtest.deadline <= now) {
			throw new DomainError("BAD_REQUEST", "Batas waktu subtest telah habis");
		}

		return { attemptId: attempt.id, subtestId: subtest.subtestId };
	}

	async function requireQuestionInActiveSubtest(tryoutId: number, questionId: number, userId: string) {
		const { attemptId, subtestId } = await require(tryoutId, userId);
		const belongs = await tryoutRepository.isQuestionInSubtest(subtestId, questionId);
		if (!belongs) {
			throw new DomainError("BAD_REQUEST", "Soal tidak termasuk dalam subtes yang sedang aktif");
		}
		return attemptId;
	}

	return {
		require,

		async saveAnswer(input: SaveAnswerInput, userId: string) {
			const attemptId = await requireQuestionInActiveSubtest(input.tryoutId, input.questionId, userId);
			const answerFields: AnswerFields = {
				selectedChoiceId: input.answerType === "choice" ? input.selectedChoiceId : null,
				selectedChoiceIds: input.answerType === "complex" ? input.selectedChoiceIds : null,
				essayAnswer: input.answerType === "essay" ? input.essayAnswer : null,
			};
			await withErrorFallback("Gagal menyimpan jawaban.", () =>
				tryoutRepository.upsertAnswer(attemptId, input.questionId, answerFields),
			);
			return { success: true as const };
		},

		async toggleRaguRagu(input: { tryoutId: number; questionId: number }, userId: string) {
			const attemptId = await requireQuestionInActiveSubtest(input.tryoutId, input.questionId, userId);
			await withErrorFallback("Gagal menyimpan status ragu-ragu.", () =>
				tryoutRepository.toggleAnswerDoubtful(attemptId, input.questionId),
			);
			return { success: true as const };
		},
	};
}

export const activeSubtestService = createActiveSubtestService({
	tryoutRepository: createTryoutRepository(db),
});

export type SubmitRepository = Pick<
	TryoutRepository,
	| "lockAttemptByTryoutIdAndUserIdForUpdate"
	| "lockAttemptByIdForUpdate"
	| "getAttemptForSubmissionByTryoutIdAndUserId"
	| "getAttemptForSubmissionById"
	| "getExpiredOngoingAttemptIds"
	| "finishSubtestAttempt"
	| "finishAttempt"
	| "createSubtestAttempts"
	| "updateAttemptBreakAndDeadline"
>;

export type TimelineMutationRepository = Omit<
	SubmitRepository,
	| "lockAttemptByTryoutIdAndUserIdForUpdate"
	| "lockAttemptByIdForUpdate"
	| "getAttemptForSubmissionByTryoutIdAndUserId"
	| "getAttemptForSubmissionById"
	| "getExpiredOngoingAttemptIds"
>;

export type SubmitScoring = Pick<
	ScoringRepository,
	| "getSubtestAttemptScoreInputsByAttemptId"
	| "getAnswersWithSelectedChoiceByAttemptId"
	| "getSubtestQuestionsForScoringBySubtestIds"
	| "getChoiceCorrectnessByQuestionIds"
	| "updateAttemptScores"
>;

export type TimelineWriters = { tryoutRepository: TimelineMutationRepository; scoringRepository: SubmitScoring };

export function toTimelineInput(
	attempt: Pick<SubmissionAttempt, "status" | "deadline" | "breakEndsAt" | "subtestAttempts">,
	subtests: NonNullable<SubmissionAttempt["tryout"]>["subtests"],
) {
	return {
		attemptStatus: attempt.status,
		attemptDeadline: attempt.deadline,
		breakEndsAt: attempt.breakEndsAt ?? null,
		subtests: subtests.map((subtest) => ({ id: subtest.id, order: subtest.order, durationMinutes: subtest.duration })),
		subtestAttempts: attempt.subtestAttempts,
	};
}

export type SubmitServiceDependencies = {
	tryoutRepository: SubmitRepository;
	scoringRepository: SubmitScoring;
	withTransaction: <T>(fn: (tx: TryoutTransaction<SubmitRepository, SubmitScoring>) => Promise<T>) => Promise<T>;
};

type AttemptScoringContext = {
	category?: TryoutCategory;
	tryoutSubtestIds?: number[];
};

function pushToGroup<K, V>(map: Map<K, V[]>, key: K, value: V) {
	const list = map.get(key);
	if (list) list.push(value);
	else map.set(key, [value]);
}

async function calculateScores(
	scoringRepository: SubmitScoring,
	attemptId: number,
	context?: AttemptScoringContext,
): Promise<TryoutScoreResult> {
	const category = context?.category ?? "utbk";
	const [subtestAttempts, userAnswers] = await Promise.all([
		scoringRepository.getSubtestAttemptScoreInputsByAttemptId(attemptId),
		scoringRepository.getAnswersWithSelectedChoiceByAttemptId(attemptId),
	]);
	const allSubtestIds = Array.from(
		new Set([...subtestAttempts.map((sa) => sa.subtestId), ...(context?.tryoutSubtestIds ?? [])]),
	);
	if (allSubtestIds.length === 0) {
		return { subtests: [], totalScore: 0 };
	}

	const answerMap = new Map(userAnswers.map((answer) => [answer.questionId, answer]));
	const joinedQuestions = await scoringRepository.getSubtestQuestionsForScoringBySubtestIds(allSubtestIds);
	const questionsBySubtest = new Map<number, number[]>();
	const questionMap = new Map<number, { id: number; type: QuestionType; essayCorrectAnswer: string | null }>();
	const complexQuestionIds: number[] = [];

	for (const row of joinedQuestions) {
		pushToGroup(questionsBySubtest, row.subtestId, row.questionId);
		if (!questionMap.has(row.questionId)) {
			questionMap.set(row.questionId, {
				id: row.questionId,
				type: row.type,
				essayCorrectAnswer: row.essayCorrectAnswer,
			});
			if (row.type === "multiple_choice_complex") {
				complexQuestionIds.push(row.questionId);
			}
		}
	}
	const allComplexChoices =
		complexQuestionIds.length > 0 ? await scoringRepository.getChoiceCorrectnessByQuestionIds(complexQuestionIds) : [];
	const choicesByQuestion = new Map<number, Array<{ id: number; isCorrect: boolean }>>();
	for (const choice of allComplexChoices) {
		pushToGroup(choicesByQuestion, choice.questionId, { id: choice.id, isCorrect: choice.isCorrect });
	}

	const subtestScores: SubtestScoreResult[] = [];
	const subtestScoreBySubtestId = new Map<number, number>();

	for (const subtestAttempt of subtestAttempts) {
		const subtestQuestionIds = questionsBySubtest.get(subtestAttempt.subtestId) ?? [];
		if (subtestQuestionIds.length === 0) {
			continue;
		}

		let correctCount = 0;
		const totalCount = subtestQuestionIds.length;

		for (const questionId of subtestQuestionIds) {
			const userAnswer = answerMap.get(questionId);
			const questionData = questionMap.get(questionId);
			if (!userAnswer || !questionData) {
				continue;
			}

			if (questionData.type === "multiple_choice") {
				if (scoreMultipleChoice(userAnswer.selectedChoiceCorrect)) {
					correctCount++;
				}
			} else if (questionData.type === "multiple_choice_complex") {
				const selectedIds = userAnswer.selectedChoiceIds ?? [];
				const choices = choicesByQuestion.get(questionId) ?? [];
				if (scoreComplexChoice(selectedIds, choices)) {
					correctCount++;
				}
			} else if (questionData.type === "essay") {
				if (scoreEssay(userAnswer.essayAnswer, questionData.essayCorrectAnswer)) {
					correctCount++;
				}
			}
		}

		const score = getScoreFromMap(subtestAttempt.scoringMap, correctCount, totalCount, category);
		subtestScoreBySubtestId.set(subtestAttempt.subtestId, score);
		subtestScores.push({
			subtestAttemptId: subtestAttempt.id,
			subtestId: subtestAttempt.subtestId,
			score,
			correct: correctCount,
			total: totalCount,
		});
	}

	const scoresForTotal: number[] = [];
	for (const subtestId of allSubtestIds) {
		const subtestQuestionIds = questionsBySubtest.get(subtestId) ?? [];
		if (subtestQuestionIds.length === 0) {
			continue;
		}
		scoresForTotal.push(subtestScoreBySubtestId.get(subtestId) ?? 0);
	}

	const totalScore = calcTotalScore(scoresForTotal, category);
	return { subtests: subtestScores, totalScore };
}

const EXPIRED_ATTEMPT_BATCH = 200;

export function createSubmitService({ tryoutRepository, withTransaction }: SubmitServiceDependencies) {
	async function closeAndScoreAttempt(
		tx: TimelineWriters,
		attemptId: number,
		completedAt?: Date,
		options?: AttemptScoringContext & { autoSubmitted?: boolean },
	) {
		await tx.tryoutRepository.finishAttempt(attemptId, { completedAt, autoSubmitted: options?.autoSubmitted ?? true });
		const scores = await calculateScores(tx.scoringRepository, attemptId, {
			category: options?.category,
			tryoutSubtestIds: options?.tryoutSubtestIds,
		});
		await tx.scoringRepository.updateAttemptScores(attemptId, scores);
		return scores;
	}

	async function finalizeAttempt(attemptId: number, now = new Date()): Promise<void> {
		await withTransaction(async (tx) => {
			const { tryoutRepository } = tx;
			await tryoutRepository.lockAttemptByIdForUpdate(attemptId);
			const attempt = await tryoutRepository.getAttemptForSubmissionById(attemptId);
			if (attempt?.status === "finished") return;
			if (attempt?.tryout) {
				const missing = planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now);
				await tryoutRepository.createSubtestAttempts(
					missing.map(({ kind: _k, ...subtestAttempt }) => ({ tryoutAttemptId: attemptId, ...subtestAttempt })),
				);
			}
			await closeAndScoreAttempt(tx, attemptId, now, {
				autoSubmitted: true,
				category: attempt?.tryout?.category,
				tryoutSubtestIds: attempt?.tryout?.subtests.map((s) => s.id),
			});
		});
	}

	async function finalizeExpiredAttempt(attemptId: number): Promise<void> {
		await withErrorFallback("Gagal menyimpan skor tryout.", () => finalizeAttempt(attemptId));
	}

	async function applyTimelineMutations(
		tx: TimelineWriters,
		attemptId: number,
		mutations: TimelineMutation[],
		scoringContext?: AttemptScoringContext,
	) {
		const { tryoutRepository } = tx;
		const inserts: SubtestAttemptInsert[] = [];
		for (const mutation of mutations) {
			if (mutation.kind === "finish_subtest") {
				await tryoutRepository.finishSubtestAttempt(mutation.subtestAttemptId, {
					completedAt: mutation.completedAt,
					autoSubmitted: mutation.autoSubmitted,
				});
			} else if (mutation.kind === "insert_subtest") {
				const { kind: _kind, ...values } = mutation;
				inserts.push({ tryoutAttemptId: attemptId, ...values });
			}
		}
		const insertedSubtests = await tryoutRepository.createSubtestAttempts(inserts);
		let scores: TryoutScoreResult | null = null;
		for (const mutation of mutations) {
			if (mutation.kind === "set_break")
				await tryoutRepository.updateAttemptBreakAndDeadline(attemptId, mutation.breakEndsAt, mutation.overallDeadline);
			if (mutation.kind === "finish_attempt") {
				scores = await withErrorFallback("Gagal menyimpan skor tryout.", () =>
					closeAndScoreAttempt(tx, attemptId, mutation.completedAt, {
						autoSubmitted: true,
						category: scoringContext?.category,
						tryoutSubtestIds: scoringContext?.tryoutSubtestIds,
					}),
				);
			}
		}
		return { insertedSubtests, scores };
	}

	return {
		applyTimelineMutations,
		finalizeExpiredAttempt,

		async reconcileFindAttempt(tryoutId: number, userId: string, now = new Date()) {
			return withErrorFallback("Gagal memproses batas waktu subtest.", () =>
				withTransaction(async (tx) => {
					const { tryoutRepository } = tx;
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(tryoutId, userId);
					if (!attempt || attempt.isRevoked || !attempt.tryout) {
						return { attempt, phase: { phase: "finished" as const, autoSubmittedSubtestId: null } };
					}

					const reconciled = reconcileTimeline(toTimelineInput(attempt, attempt.tryout.subtests), now);
					if (reconciled.mutations.length === 0) return { attempt, phase: reconciled.phase };

					await applyTimelineMutations(tx, attempt.id, reconciled.mutations, {
						category: attempt.tryout.category,
						tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
					});
					return {
						attempt: (await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(tryoutId, userId)) ?? attempt,
						phase: reconciled.phase,
					};
				}),
			);
		},

		async sweepExpiredAttempts(now = new Date()): Promise<{ finalized: number; failedAttemptIds: number[] }> {
			const attemptIds = await tryoutRepository.getExpiredOngoingAttemptIds(now, EXPIRED_ATTEMPT_BATCH);
			const failedAttemptIds: number[] = [];
			let finalized = 0;

			for (const attemptId of attemptIds) {
				try {
					await finalizeAttempt(attemptId, now);
					finalized++;
				} catch (error) {
					failedAttemptIds.push(attemptId);
					console.error(`[cron] Gagal menyelesaikan pengerjaan ${attemptId}.`, error);
				}
			}

			return { finalized, failedAttemptIds };
		},

		async submitSubtest(input: { tryoutId: number; subtestId: number }, userId: string, now = new Date()) {
			return withErrorFallback("Gagal menyimpan progres subtest.", () =>
				withTransaction(async (tx) => {
					const { tryoutRepository } = tx;
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(input.tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (!attempt.tryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

					const plan = planSubmitSubtest(toTimelineInput(attempt, attempt.tryout.subtests), input.subtestId, now);
					if (plan.kind === "invalid") throw new DomainError("BAD_REQUEST", "Subtest tidak aktif");

					const applied =
						plan.mutations.length > 0
							? await applyTimelineMutations(tx, attempt.id, plan.mutations, {
									category: attempt.tryout.category,
									tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
								})
							: null;
					if (plan.kind === "next") {
						return {
							success: true as const,
							tryoutCompleted: false as const,
							nextSubtestId: plan.nextSubtestId,
							breakDeadline: plan.breakDeadline,
							autoCompletedByTimer: plan.autoCompletedByTimer,
						};
					}

					return {
						success: true as const,
						tryoutCompleted: true as const,
						score: applied?.scores?.totalScore ?? attempt.score ?? 0,
						autoCompletedByTimer: plan.autoCompletedByTimer,
					};
				}),
			);
		},

		async submitTryout(input: { tryoutId: number }, userId: string, now = new Date()) {
			return withErrorFallback("Gagal menyimpan skor tryout.", () =>
				withTransaction(async (tx) => {
					const { tryoutRepository } = tx;
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(input.tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (attempt.status === "finished") {
						return { success: true as const, score: attempt.score ?? 0 };
					}

					if (attempt.tryout) {
						const missing = planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now);
						await tryoutRepository.createSubtestAttempts(
							missing.map(({ kind: _k, ...subtestAttempt }) => ({
								tryoutAttemptId: attempt.id,
								...subtestAttempt,
								autoSubmitted: false,
							})),
						);
					}

					const scores = await closeAndScoreAttempt(tx, attempt.id, now, {
						autoSubmitted: false,
						category: attempt.tryout?.category,
						tryoutSubtestIds: attempt.tryout?.subtests.map((subtest) => subtest.id),
					});

					return { success: true as const, score: scores.totalScore };
				}),
			);
		},
	};
}

export const submitService = createSubmitService({
	tryoutRepository: createTryoutRepository(db),
	scoringRepository: createScoringRepository(db),
	withTransaction: runInTransaction,
});
