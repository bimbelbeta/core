import type {
	AttemptStatusFilter,
	QuestionOrder,
	TryoutCategory,
	TryoutLevel,
	TryoutStatus,
} from "@bimbelbeta/contract/common/enums";
import { LIVE_FINISHED_HOURS, LIVE_IDLE_MINUTES } from "@bimbelbeta/contract/common/enums";
import { canAccessContent } from "@bimbelbeta/contract/common/feature-flags";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { matchSubjectByName } from "@/features/subject/domain";
import { createSubjectRepository } from "@/features/subject/repository";
import type { SubjectRepository } from "@/features/subject/repository";
import { readTiptapContent } from "@/lib/content-utils";
import type { TiptapDocument } from "@/lib/content-utils";
import { DomainError, withErrorFallback } from "@/lib/domain-error";
import {
	buildDateIdCursorPage,
	buildIdCursorPage,
	buildOrderIdCursorPage,
	buildRankingCursorPage,
	decodeDateIdPage,
	decodeIdPage,
	decodeOrderIdPage,
	decodeRankingPage,
} from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import { setSpanAttributes, withSpan } from "@/lib/tracing";
import { pickDefined } from "@/lib/utils";
import {
	areScoringMapsEqual,
	availabilityOf,
	calcTryoutMaxScore,
	computeExportSubtestScores,
	computeOverallDeadline,
	computeRecalculatedScores,
	flattenReviewQuestions,
	flattenTryoutQuestions,
	generateAccessCode,
	hashAccessCode,
	INTER_SUBTEST_BREAK_MS,
	isCategoryInLevel,
	isTkaCategory,
	planMissingSubtestsForFinalization,
	planStartSubtest,
	planSubmitSubtest,
	pushToGroup,
	rankWeakestSubtests,
	reconcileTimeline,
	scoreAttempt,
	selectLatestAnswers,
	subtestNameKey,
	toTimelineInput,
} from "./domain";
import type { TimelineMutation, TryoutScoreResult } from "./domain";
import { createTryoutRepository, runInTransaction } from "./repository";
import type { ActiveAnswerWrite, TimelineWrites, TryoutRepository, TryoutTransaction } from "./repository";

export type CreateTryoutInput = {
	title: string;
	description?: string | null;
	category: TryoutCategory;
	startsAt?: string;
	endsAt?: string;
};

export type UpdateTryoutInput = Partial<CreateTryoutInput> & {
	id: number;
	status?: TryoutStatus;
};

export type ListTryoutInput = PageInput & {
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
	questionOrder?: QuestionOrder;
};

export type UpdateSubtestInput = {
	id: number;
	name?: string;
	description?: string | null;
	duration?: number;
	questionOrder?: QuestionOrder;
	scoringMap?: Record<string, number> | null;
};

export type ReorderSubtestsInput = { tryoutId: number; subtestIds: number[] };

export type ListAttemptInput = PageInput & { id: number; search?: string; status?: AttemptStatusFilter };
export type BySubtestInput = { subtestId: number };
export type AddQuestionInput = { subtestId: number; questionId: number; order?: number };
export type BulkQuestionsInput = { subtestId: number; questionIds: number[] };

export type StartTryoutInput = {
	id: number;
	imageUrl?: string;
	useCredit?: boolean;
	accessCode?: string;
	retake?: boolean;
};

const INVALID_START_ERRORS = {
	subtest_not_found: ["NOT_FOUND", "Subtest tidak ditemukan"],
	attempt_finished: ["BAD_REQUEST", "Tryout telah berakhir"],
	prerequisite_not_finished: ["BAD_REQUEST", "Selesaikan subtest sebelumnya terlebih dahulu"],
} as const;

export type WrongQuestionsInput = PageInput & { level: TryoutLevel; subtest?: string };

export type SaveAnswerInput =
	| { tryoutId: number; attemptId?: number; questionId: number; answerType: "choice"; selectedChoiceId: number }
	| { tryoutId: number; attemptId?: number; questionId: number; answerType: "complex"; selectedChoiceIds: number[] }
	| { tryoutId: number; attemptId?: number; questionId: number; answerType: "essay"; essayAnswer: string };

type AttemptScoringContext = {
	category?: TryoutCategory;
	tryoutSubtestIds?: number[];
};

async function calculateScores(
	tryoutRepository: TryoutRepository,
	attemptId: number,
	context?: AttemptScoringContext,
): Promise<TryoutScoreResult> {
	const category = context?.category ?? "utbk";
	const subtestAttempts = await tryoutRepository.getSubtestAttemptScoreInputsByAttemptId(attemptId);
	const allSubtestIds = Array.from(
		new Set([
			...subtestAttempts.map((subtestAttempt) => subtestAttempt.subtestId),
			...(context?.tryoutSubtestIds ?? []),
		]),
	);
	if (allSubtestIds.length === 0) {
		return { subtests: [], totalScore: 0 };
	}

	const joinedQuestions = await tryoutRepository.getSubtestQuestionsForScoringBySubtestIdsAndAttemptId(
		allSubtestIds,
		attemptId,
	);
	const questionsBySubtest = new Map<number, number[]>();
	const questionMap = new Map(joinedQuestions.map((row) => [row.questionId, row]));
	const choicesByQuestion = new Map<number, { id: number; isCorrect: boolean }[]>();

	for (const row of joinedQuestions) {
		pushToGroup(questionsBySubtest, row.subtestId, row.questionId);
		if (row.complexChoices && !choicesByQuestion.has(row.questionId)) {
			choicesByQuestion.set(row.questionId, row.complexChoices);
		}
	}

	const subtestAttemptBySubtestId = new Map(
		subtestAttempts.map((subtestAttempt) => [subtestAttempt.subtestId, subtestAttempt]),
	);
	const subtests = allSubtestIds.map((subtestId) => {
		const subtestAttempt = subtestAttemptBySubtestId.get(subtestId);
		return {
			subtestId,
			subtestAttemptId: subtestAttempt?.id,
			scoringMap: subtestAttempt?.scoringMap,
		};
	});

	return scoreAttempt({
		category,
		subtests,
		questionsBySubtest,
		questionById: questionMap,
		choicesByQuestion,
		answerByQuestion: questionMap,
	});
}

async function recalculateTryoutScores(tryoutRepository: TryoutRepository, tryoutIds: number[]) {
	if (tryoutIds.length === 0) return;
	const data = await tryoutRepository.getRecalculationScoringDataByTryoutIds(tryoutIds);
	if (!data) return;
	const { subtestUpdates, attemptUpdates } = computeRecalculatedScores(data);
	await tryoutRepository.updateBatchAttemptScores(subtestUpdates, attemptUpdates);
}

async function getExportSubtestScores(tryoutRepository: TryoutRepository, attemptIds: number[]) {
	const data = await tryoutRepository.getExportSubtestScoreDataByAttemptIds(attemptIds);
	return computeExportSubtestScores(data);
}

const NO_TIMELINE_WRITES: TimelineWrites = {
	finishedSubtests: [],
	insertedSubtests: [],
	breakAndDeadline: null,
	finishedAttempt: null,
};

function toTimelineWrites(mutations: TimelineMutation[]): TimelineWrites {
	const writes: TimelineWrites = { ...NO_TIMELINE_WRITES, finishedSubtests: [], insertedSubtests: [] };
	for (const mutation of mutations) {
		if (mutation.kind === "finish_subtest") {
			writes.finishedSubtests.push({
				id: mutation.subtestAttemptId,
				completedAt: mutation.completedAt,
				autoSubmitted: mutation.autoSubmitted,
			});
		} else if (mutation.kind === "insert_subtest") {
			const { kind: _kind, ...values } = mutation;
			writes.insertedSubtests.push(values);
		} else if (mutation.kind === "set_break") {
			writes.breakAndDeadline = { breakEndsAt: mutation.breakEndsAt, deadline: mutation.overallDeadline };
		} else {
			writes.finishedAttempt = { completedAt: mutation.completedAt, autoSubmitted: true };
		}
	}
	return writes;
}

const EXPIRED_ATTEMPT_BATCH = 200;
const WEAKEST_SUBTEST_TRYOUT_COUNT = 3;
const WEAKEST_SUBTEST_LIMIT = 3;

function isTryoutOpen(tryout: { status: TryoutStatus; startsAt: Date | null; endsAt: Date | null }, now = new Date()) {
	return tryout.status === "published" && availabilityOf(tryout, now) === "open";
}

export type TryoutServiceDependencies = {
	tryoutRepository: TryoutRepository;
	subjectRepository: SubjectRepository;
	withTransaction?: <T>(fn: (tx: TryoutTransaction) => Promise<T>) => Promise<T>;
};

async function calculateAndSaveScores(
	tryoutRepository: TryoutRepository,
	attemptId: number,
	context?: AttemptScoringContext,
) {
	return withSpan(
		"tryout.score_attempt",
		{
			attributes: {
				"attempt.id": attemptId,
				"tryout.category": context?.category,
			},
		},
		async () => {
			const scores = await calculateScores(tryoutRepository, attemptId, context);
			await tryoutRepository.updateAttemptScores(attemptId, scores);
			return scores;
		},
	);
}

async function applyTimelineMutations(
	tryoutRepository: TryoutRepository,
	attemptId: number,
	mutations: TimelineMutation[],
	scoringContext?: AttemptScoringContext,
) {
	const writes = toTimelineWrites(mutations);
	if (!writes.finishedAttempt) {
		return { insertedSubtests: await tryoutRepository.applyTimelineWrites(attemptId, writes), scores: null };
	}
	return withErrorFallback("Gagal menyimpan skor tryout.", async () => {
		const insertedSubtests = await tryoutRepository.applyTimelineWrites(attemptId, writes);
		return { insertedSubtests, scores: await calculateAndSaveScores(tryoutRepository, attemptId, scoringContext) };
	});
}

type DocumentNode = TiptapDocument["content"][number];

function flattenNodes(nodes: DocumentNode[]): DocumentNode[] {
	return nodes.flatMap((node) => [node, ...flattenNodes(node.content ?? [])]);
}

function getImageUrls({ type, attrs }: DocumentNode) {
	if (type !== "image" || typeof attrs !== "object" || attrs === null || !("src" in attrs)) return [];
	return typeof attrs.src === "string" ? [attrs.src] : [];
}

function isFormula({ type, attrs }: DocumentNode) {
	if (type !== "inlineMath" && type !== "blockMath") return false;
	if (typeof attrs !== "object" || attrs === null || !("latex" in attrs)) return false;
	return typeof attrs.latex === "string" && attrs.latex.trim() !== "";
}

function isVisibleNode(node: DocumentNode) {
	return node.type === "image" || Boolean(node.text?.trim()) || isFormula(node);
}

function hasDuplicateChoices(choices: { content: string }[]) {
	const texts = choices.map((choice) => choice.content.trim().replaceAll(/\s+/g, " ").toLowerCase());
	return new Set(texts).size < texts.length;
}

export function createTryoutService({
	tryoutRepository,
	subjectRepository,
	withTransaction = runInTransaction,
}: TryoutServiceDependencies) {
	async function getSubtestNames(subtestIds: number[]) {
		const rows = await tryoutRepository.getSubtestNamesByIds(Array.from(new Set(subtestIds)));
		return new Map(rows.map((row) => [row.id, row.name]));
	}

	async function getReviewQuestions(
		attempt: { id: number; subtestAttempts: { subtestId: number; status: string }[] },
		subtestId: number,
	) {
		const subtestAttempt = attempt.subtestAttempts.find((item) => item.subtestId === subtestId);
		if (subtestAttempt?.status !== "finished") {
			throw new DomainError("BAD_REQUEST", "Subtest belum selesai atau tidak ditemukan.");
		}
		return flattenReviewQuestions(
			await tryoutRepository.getReviewSubtestQuestionsBySubtestIdAndAttemptId(subtestId, attempt.id),
		);
	}

	async function finalizeAttempt(attemptId: number, now = new Date()): Promise<void> {
		await withTransaction(async ({ tryoutRepository }) => {
			await tryoutRepository.lockAttemptByIdForUpdate(attemptId);
			const attempt = await tryoutRepository.getAttemptForSubmissionById(attemptId);
			if (attempt?.status === "finished") return;
			await tryoutRepository.applyTimelineWrites(attemptId, {
				...NO_TIMELINE_WRITES,
				insertedSubtests: attempt?.tryout
					? planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now).map(
							({ kind: _k, ...subtestAttempt }) => subtestAttempt,
						)
					: [],
				finishedAttempt: { completedAt: now, autoSubmitted: true },
			});
			await calculateAndSaveScores(tryoutRepository, attemptId, {
				category: attempt?.tryout?.category,
				tryoutSubtestIds: attempt?.tryout?.subtests.map((subtest) => subtest.id),
			});
		});
	}

	async function reconcileFindAttempt(tryoutId: number, userId: string, now = new Date()) {
		return withErrorFallback("Gagal memproses batas waktu subtest.", () =>
			withTransaction(async ({ tryoutRepository }) => {
				await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(tryoutId, userId);
				const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(tryoutId, userId);
				if (!attempt || attempt.isRevoked || !attempt.tryout) {
					return { attempt, phase: { phase: "finished" as const, autoSubmittedSubtestId: null } };
				}

				const reconciled = reconcileTimeline(toTimelineInput(attempt, attempt.tryout.subtests), now);
				if (reconciled.mutations.length === 0) return { attempt, phase: reconciled.phase };

				await applyTimelineMutations(tryoutRepository, attempt.id, reconciled.mutations, {
					category: attempt.tryout.category,
					tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
				});
				return {
					attempt: (await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(tryoutId, userId)) ?? attempt,
					phase: reconciled.phase,
				};
			}),
		);
	}

	async function writeInActiveSubtest(
		{ tryoutId, attemptId, questionId }: { tryoutId: number; attemptId?: number; questionId: number },
		userId: string,
		write: ActiveAnswerWrite,
		fallbackMessage: string,
	) {
		const scope = await withErrorFallback(fallbackMessage, () =>
			tryoutRepository.writeAnswerInActiveSubtest({ tryoutId, attemptId, questionId, userId, now: new Date() }, write),
		);
		if (!scope) throw new DomainError("BAD_REQUEST", "Tidak ada pengerjaan yang aktif");
		setSpanAttributes({ "attempt.id": scope.attemptId });
		if (scope.breakActive) throw new DomainError("BAD_REQUEST", "Subtest belum dimulai");
		if (scope.subtestId === null) {
			throw new DomainError("BAD_REQUEST", scope.hasBreak ? "Subtest belum dimulai" : "Tidak ada subtest yang aktif");
		}
		if (scope.deadlinePassed) throw new DomainError("BAD_REQUEST", "Batas waktu subtest telah habis");
		if (!scope.questionInSubtest) {
			throw new DomainError("BAD_REQUEST", "Soal tidak termasuk dalam subtest yang sedang aktif");
		}
		return { success: true as const };
	}

	return {
		async createTryout(input: CreateTryoutInput) {
			const created = await tryoutRepository.createTryout({
				title: input.title,
				description: input.description ?? null,
				category: input.category,
				status: "draft",
				startsAt: input.startsAt ? new Date(input.startsAt) : null,
				endsAt: input.endsAt ? new Date(input.endsAt) : null,
			});
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat tryout");
			return { message: "Tryout berhasil dibuat", id: created.id };
		},

		async duplicateTryout(input: { id: number }) {
			const id = await withTransaction(async ({ tryoutRepository }) => {
				const source = await tryoutRepository.getTryoutById(input.id);
				if (!source) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				const copy = await tryoutRepository.createTryout({
					title: `Salinan ${source.title}`,
					description: source.description,
					passingGrade: source.passingGrade,
					category: source.category,
					status: "draft",
				});
				if (!copy) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal menduplikat tryout");

				const sourceSubtests = await tryoutRepository.getSubtestsByTryoutId(source.id);
				if (sourceSubtests.length === 0) return copy.id;
				const copiedSubtests = await tryoutRepository.createSubtests(
					sourceSubtests.map(({ id: _id, ...subtest }) => ({ ...subtest, tryoutId: copy.id })),
				);

				const copiedIdByOrder = new Map(copiedSubtests.map((subtest) => [subtest.order, subtest.id]));
				const copiedIdBySourceId = new Map(
					sourceSubtests.map((subtest) => [subtest.id, copiedIdByOrder.get(subtest.order)]),
				);
				const links = await tryoutRepository.getSubtestQuestionLinksByTryoutId(source.id);
				const copiedLinks = links.flatMap((link) => {
					const subtestId = copiedIdBySourceId.get(link.subtestId);
					return subtestId === undefined ? [] : [{ ...link, subtestId }];
				});
				if (copiedLinks.length > 0) await tryoutRepository.createSubtestQuestions(copiedLinks);
				return copy.id;
			});
			return { message: "Tryout berhasil diduplikat", id };
		},

		async getTryoutsForAdmin(input: ListTryoutInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);
			const newestFirst = input.sort !== "terlama";

			const [rows, totalCount] = await Promise.all([
				tryoutRepository.getTryoutsForAdmin({
					limit,
					backward: isBackward,
					cursorId,
					search: input.search,
					category: input.category,
					status: input.status,
					newestFirst,
				}),
				tryoutRepository.countTryoutsForAdmin({
					search: input.search,
					category: input.category,
					status: input.status,
				}),
			]);

			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);

			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async getTryoutForAdmin(input: { id: number }) {
			const [tryoutData, subtestsData] = await Promise.all([
				tryoutRepository.getTryoutById(input.id),
				tryoutRepository.getSubtestsByTryoutId(input.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			return {
				tryout: tryoutData,
				subtests: subtestsData,
			};
		},

		/** TL;DR: images can only be checked by a browser, so every question that uses one is returned with its URLs. */
		async getPublishWarnings(input: { id: number }) {
			const tryoutData = await tryoutRepository.getTryoutWithQuestionsById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			return {
				questions: tryoutData.subtests.flatMap((subtest) =>
					subtest.questions.flatMap(({ question }, index) => {
						if (!question) return [];
						const content = flattenNodes(readTiptapContent(question.contentJson, question.content).content);
						const discussion = flattenNodes(readTiptapContent(question.discussionJson, question.discussion).content);
						const problems = [
							...(discussion.some(isVisibleNode) ? [] : ["missingDiscussion" as const]),
							...(hasDuplicateChoices(question.choices) ? ["duplicateChoices" as const] : []),
						];
						const imageUrls = Array.from(new Set([...content, ...discussion].flatMap(getImageUrls)));
						if (problems.length === 0 && imageUrls.length === 0) return [];
						return [
							{
								id: question.id,
								subtestId: subtest.id,
								subtestName: subtest.name,
								position: index + 1,
								problems,
								imageUrls,
							},
						];
					}),
				),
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

			await withTransaction(async ({ tryoutRepository }) => {
				const existing = await tryoutRepository.getTryoutById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				if (input.status === "published" && existing.status !== "published") {
					const subtests = await tryoutRepository.getSubtestsByTryoutId(input.id);
					if (subtests.length === 0 || subtests.some((subtest) => subtest.questionCount === 0)) {
						throw new DomainError(
							"BAD_REQUEST",
							"Tryout belum bisa diterbitkan. Pastikan ada minimal 1 subtest dan semua subtest sudah punya soal.",
						);
					}
				}

				const updated = await tryoutRepository.updateTryout(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

				if (input.category !== undefined && isTkaCategory(existing.category) !== isTkaCategory(input.category)) {
					await recalculateTryoutScores(tryoutRepository, [input.id]);
				}
			});

			return { message: "Tryout berhasil diperbarui" };
		},

		async removeTryout(input: { id: number }) {
			if (await tryoutRepository.hasAttemptsByTryoutId(input.id)) {
				throw new DomainError(
					"BAD_REQUEST",
					"Tryout ini sudah dikerjakan siswa. Arsipkan agar hasilnya tetap tersimpan.",
				);
			}

			const removed = await tryoutRepository.deleteTryout(input.id);
			if (!removed) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			return { message: "Tryout berhasil dihapus" };
		},

		async getAccessCodes(input: ListAccessCodeInput) {
			return await tryoutRepository.getAccessCodesByTryoutId(input.id);
		},

		async createAccessCode(input: CreateAccessCodeInput) {
			const existingTryout = await tryoutRepository.getTryoutIdById(input.id);
			if (!existingTryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			if (input.maxUses !== undefined && input.maxUses <= 0) {
				throw new DomainError("BAD_REQUEST", "Maksimal penggunaan harus lebih dari 0");
			}

			const plainCode = (input.code?.trim() || generateAccessCode()).toUpperCase();
			const codeHash = hashAccessCode(plainCode);

			const duplicate = await tryoutRepository.getAccessCodeByTryoutIdAndCodeHash(input.id, codeHash);
			if (duplicate) throw new DomainError("BAD_REQUEST", "Kode akses sudah ada untuk tryout ini");

			const created = await tryoutRepository.createAccessCode({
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
			const updated = await tryoutRepository.updateAccessCodeStatus(input.id, input.accessCodeId, input.isActive);
			if (!updated) throw new DomainError("NOT_FOUND", "Kode akses tidak ditemukan");
			return updated;
		},

		async getAttempts(input: ListAttemptInput) {
			const { limit, backward: isBackward, cursorOrderId, hasCursor } = decodeOrderIdPage(input, 10);

			const rows = await tryoutRepository.getAttemptsWithUsersByTryoutId(input.id, {
				limit,
				backward: isBackward,
				cursor: cursorOrderId,
				search: input.search?.trim() || undefined,
				status: input.status,
			});
			const { items: pagedItems, pageInfo } = buildOrderIdCursorPage(rows, limit, isBackward, hasCursor);

			const subtestAttemptsByAttemptId = new Map<number, { subtestId: number; score: number | null }[]>();
			if (pagedItems.length > 0) {
				const subtestAttempts = await tryoutRepository.getSubtestAttemptScoresByAttemptIds(
					pagedItems.map((row) => row.id),
				);
				for (const { tryoutAttemptId, subtestId, score } of subtestAttempts) {
					const attempts = subtestAttemptsByAttemptId.get(tryoutAttemptId) ?? [];
					attempts.push({ subtestId, score });
					subtestAttemptsByAttemptId.set(tryoutAttemptId, attempts);
				}
			}

			return {
				items: pagedItems.map(({ id, attempt, rank, user }) => ({
					id,
					attempt: { ...attempt, rank },
					user,
					subtestAttempts: subtestAttemptsByAttemptId.get(id) ?? [],
				})),
				pageInfo,
			};
		},

		/** Read only: the timeline is projected in memory and never saved, so polling cannot advance or close an attempt. */
		async getLiveAttempts(input: PageInput & { id: number; search?: string }, now = new Date()) {
			const { limit, backward, cursorOrderId, hasCursor } = decodeOrderIdPage(input);
			const [subtests, live] = await Promise.all([
				tryoutRepository.getSubtestsByTryoutId(input.id),
				tryoutRepository.getLiveAttemptsByTryoutId(input.id, {
					now,
					breakSince: new Date(now.getTime() - INTER_SUBTEST_BREAK_MS),
					idleSince: new Date(now.getTime() - LIVE_IDLE_MINUTES * 60_000),
					finishedSince: new Date(now.getTime() - LIVE_FINISHED_HOURS * 3_600_000),
					limit,
					backward,
					cursor: cursorOrderId,
					search: input.search?.trim() || undefined,
				}),
			]);
			const { items, pageInfo } = buildOrderIdCursorPage(live.attempts, limit, backward, hasCursor);
			const attemptIds = items.map((item) => item.id);
			const [attempts, answerCounts] =
				attemptIds.length > 0
					? await Promise.all([
							tryoutRepository.getAttemptsWithTimelineByIds(attemptIds),
							tryoutRepository.getOngoingSubtestAnswerCountsByAttemptIds(attemptIds),
						])
					: [[], []];
			const attemptById = new Map(attempts.map((attempt) => [attempt.id, attempt]));
			const answersByAttemptId = new Map(answerCounts.map((row) => [row.attemptId, row]));

			return {
				summary: live.summary,
				items: items.flatMap(({ id, status }) => {
					const attempt = attemptById.get(id);
					if (!attempt?.user) return [];
					const isFinished = status === "finished";
					const { phase } = reconcileTimeline(toTimelineInput(attempt, subtests), now);
					const current =
						isFinished || phase.phase === "finished"
							? null
							: phase.phase === "break"
								? { subtestId: phase.nextSubtestId, deadline: phase.breakEndsAt }
								: { subtestId: phase.subtestId, deadline: phase.deadline };
					const position = subtests.findIndex((subtest) => subtest.id === current?.subtestId);
					const subtest = subtests[position];
					const answers = answersByAttemptId.get(id);
					const activityTimes = [
						answers?.lastAnsweredAt,
						...attempt.subtestAttempts.flatMap(({ startedAt, completedAt }) => [startedAt, completedAt]),
					].flatMap((date) => (date ? [date.getTime()] : []));

					return [
						{
							attemptId: id,
							attemptNumber: attempt.attemptNumber,
							user: attempt.user,
							status,
							subtest: subtest
								? {
										name: subtest.name,
										position: position + 1,
										answeredCount: answers?.subtestId === subtest.id ? answers.answeredCount : 0,
										questionCount: subtest.questionCount,
									}
								: null,
							deadline: current?.deadline ?? null,
							lastActivityAt: isFinished || activityTimes.length === 0 ? null : new Date(Math.max(...activityTimes)),
							finishedAt: isFinished ? (attempt.completedAt ?? attempt.deadline) : null,
						},
					];
				}),
				pageInfo,
			};
		},

		async getAttemptForAdmin(input: { id: number; attemptId: number }) {
			const attempt = await tryoutRepository.getAttemptWithUserByIdAndTryoutId(input.attemptId, input.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Percobaan tidak ditemukan");

			const scores = await getExportSubtestScores(tryoutRepository, [attempt.id]);
			const scoreBySubtestId = new Map(scores.map((score) => [score.subtestId, score]));
			const finishedSubtestIds = new Set(
				attempt.subtestAttempts.flatMap(({ subtestId, status }) => (status === "finished" ? [subtestId] : [])),
			);

			return {
				attemptNumber: attempt.attemptNumber,
				user: attempt.user,
				finishedSubtests: attempt.subtests
					.filter((subtest) => finishedSubtestIds.has(subtest.id))
					.map((subtest) => ({
						...subtest,
						correctCount: scoreBySubtestId.get(subtest.id)?.correctCount ?? 0,
						questionCount: scoreBySubtestId.get(subtest.id)?.questionCount ?? 0,
					})),
			};
		},

		async getAttemptReviewForAdmin(input: { id: number; attemptId: number; subtestId: number }) {
			const attempt = await tryoutRepository.getAttemptWithUserByIdAndTryoutId(input.attemptId, input.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Percobaan tidak ditemukan");
			return { questions: await getReviewQuestions(attempt, input.subtestId) };
		},

		async exportAttempts(input: { id: number; includeRetakes?: boolean }) {
			const tryoutData = await tryoutRepository.getTryoutById(input.id);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const [subtests, attempts] = await Promise.all([
				tryoutRepository.getSubtestsByTryoutId(input.id),
				tryoutRepository.getExportAttemptsByTryoutId(input.id, input.includeRetakes ?? false),
			]);
			const scores =
				attempts.length > 0
					? await getExportSubtestScores(
							tryoutRepository,
							attempts.map((attempt) => attempt.id),
						)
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
			const subtest = await tryoutRepository.getSubtestById(input.id);
			if (!subtest) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			return subtest;
		},

		async createSubtest(input: CreateSubtestInput) {
			const tryoutExists = await tryoutRepository.getTryoutIdById(input.tryoutId);
			if (!tryoutExists) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const maxOrder = await tryoutRepository.getMaxSubtestOrderByTryoutId(input.tryoutId);
			const nextOrder = (maxOrder ?? 0) + 1;

			const created = await tryoutRepository.createSubtest({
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

			await withTransaction(async ({ tryoutRepository }) => {
				const existing = await tryoutRepository.getSubtestById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const updated = await tryoutRepository.updateSubtest(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				if (input.scoringMap !== undefined && !areScoringMapsEqual(existing.scoringMap, input.scoringMap)) {
					const parentTryout = await tryoutRepository.getTryoutById(existing.tryoutId);
					if (parentTryout && !isTkaCategory(parentTryout.category)) {
						await recalculateTryoutScores(tryoutRepository, [existing.tryoutId]);
					}
				}
			});

			return { message: "Subtest berhasil diperbarui" };
		},

		async reorderSubtests({ tryoutId, subtestIds }: ReorderSubtestsInput) {
			const subtests = await tryoutRepository.getSubtestsByTryoutId(tryoutId);
			const listedIds = new Set(subtestIds);
			if (subtests.length !== subtestIds.length || subtests.some((subtest) => !listedIds.has(subtest.id))) {
				throw new DomainError("BAD_REQUEST", "Daftar subtest sudah berubah. Muat ulang halaman lalu coba lagi.");
			}
			// An attempt continues with the subtests after the current one, so moving them now could make a student skip some.
			if (await tryoutRepository.hasActiveAttemptsByTryoutId(tryoutId, new Date())) {
				throw new DomainError(
					"BAD_REQUEST",
					"Masih ada siswa yang mengerjakan tryout ini. Ubah urutan subtest setelah mereka selesai.",
				);
			}
			await tryoutRepository.updateSubtestOrders(
				tryoutId,
				subtestIds.map((id, index) => ({ id, order: index + 1 })),
			);
			return { message: "Urutan subtest berhasil disimpan" };
		},

		async removeSubtest(input: { id: number }) {
			await withTransaction(async ({ tryoutRepository }) => {
				const tryoutId = await tryoutRepository.getTryoutIdBySubtestId(input.id);
				const removed = await tryoutRepository.deleteSubtest(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

				const affectedTryoutId = tryoutId ?? removed.tryoutId;
				await recalculateTryoutScores(tryoutRepository, [affectedTryoutId]);
			});
			return { message: "Subtest berhasil dihapus" };
		},

		async getSubtestQuestions(input: BySubtestInput) {
			const questionsData = await tryoutRepository.getSubtestQuestionsBySubtestId(input.subtestId);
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
			await withTransaction(async ({ tryoutRepository }) => {
				let nextOrder = input.order;
				if (nextOrder === undefined) {
					const maxOrder = await tryoutRepository.getMaxSubtestQuestionOrderBySubtestId(input.subtestId);
					nextOrder = (maxOrder ?? 0) + 1;
				}

				const existing = await tryoutRepository.getSubtestQuestionBySubtestIdAndQuestionId(
					input.subtestId,
					input.questionId,
				);
				if (existing) throw new DomainError("BAD_REQUEST", "Soal sudah ada di subtest ini");

				const tryoutId = await tryoutRepository.getTryoutIdBySubtestId(input.subtestId);
				await tryoutRepository.createSubtestQuestions([
					{ subtestId: input.subtestId, questionId: input.questionId, order: nextOrder },
				]);

				if (tryoutId !== undefined) {
					await recalculateTryoutScores(tryoutRepository, [tryoutId]);
				}
			});

			return { message: "Soal berhasil ditambahkan ke subtest" };
		},

		async bulkAddQuestionsToSubtest(input: BulkQuestionsInput) {
			if (!input.questionIds || input.questionIds.length === 0) {
				throw new DomainError("BAD_REQUEST", "Pilih minimal 1 soal");
			}

			const addedCount = await withTransaction(async ({ tryoutRepository }) => {
				const existingQuestions = await tryoutRepository.getSubtestQuestionIdsBySubtestId(input.subtestId);
				const existingIds = new Set(existingQuestions.map((question) => question.questionId));
				const newQuestionIds = [...new Set(input.questionIds)].filter((id) => !existingIds.has(id));

				if (newQuestionIds.length === 0) {
					throw new DomainError("BAD_REQUEST", "Semua soal sudah ada di subtest ini");
				}

				const maxOrder = await tryoutRepository.getMaxSubtestQuestionOrderBySubtestId(input.subtestId);
				const startOrder = (maxOrder ?? 0) + 1;
				const tryoutId = await tryoutRepository.getTryoutIdBySubtestId(input.subtestId);

				await tryoutRepository.createSubtestQuestions(
					newQuestionIds.map((questionId, index) => ({
						subtestId: input.subtestId,
						questionId,
						order: startOrder + index,
					})),
				);

				if (tryoutId !== undefined) {
					await recalculateTryoutScores(tryoutRepository, [tryoutId]);
				}

				return newQuestionIds.length;
			});

			return {
				message: "Soal berhasil ditambahkan ke subtest",
				addedCount,
			};
		},

		async reorderSubtestQuestions(input: BulkQuestionsInput) {
			const subtest = await tryoutRepository.getSubtestById(input.subtestId);
			if (!subtest) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			await tryoutRepository.updateSubtestQuestionOrders(
				input.subtestId,
				input.questionIds.map((questionId, index) => ({ questionId, order: index + 1 })),
			);
			return { message: "Urutan soal berhasil disimpan" };
		},

		async bulkRemoveQuestionsFromSubtest(input: BulkQuestionsInput) {
			if (!input.questionIds || input.questionIds.length === 0) {
				throw new DomainError("BAD_REQUEST", "Pilih minimal 1 soal");
			}

			const removedCount = await withTransaction(async ({ tryoutRepository }) => {
				const tryoutId = await tryoutRepository.getTryoutIdBySubtestId(input.subtestId);
				const removed = await tryoutRepository.deleteSubtestQuestions(input.subtestId, input.questionIds);
				if (removed.length > 0 && tryoutId !== undefined) {
					await recalculateTryoutScores(tryoutRepository, [tryoutId]);
				}
				return removed.length;
			});

			return {
				message: "Soal berhasil dihapus dari subtest",
				removedCount,
			};
		},

		async removeQuestionFromSubtest(input: { subtestId: number; questionId: number }) {
			await withTransaction(async ({ tryoutRepository }) => {
				const tryoutId = await tryoutRepository.getTryoutIdBySubtestId(input.subtestId);
				const removed = await tryoutRepository.deleteSubtestQuestions(input.subtestId, [input.questionId]);
				if (removed.length === 0) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan di subtest ini");
				if (tryoutId !== undefined) {
					await recalculateTryoutScores(tryoutRepository, [tryoutId]);
				}
			});
			return { message: "Soal berhasil dihapus dari subtest" };
		},

		async getTryouts(
			input:
				| (PageInput & {
						level?: TryoutLevel;
						category?: TryoutCategory;
				  })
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
				items: items.map(({ status, ...tryout }) => ({
					...tryout,
					isOpen: isTryoutOpen({ ...tryout, status }, now),
				})),
				pageInfo,
			};
		},

		async getActiveAttempts(caller: Session["user"]) {
			const now = new Date();
			const rows = await tryoutRepository.getActiveAttemptsByUserId(caller.id, now);
			return rows.flatMap((row) => {
				if (!row.tryout) return [];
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

		async getTryoutPreview(input: { id: number }, caller: Session["user"]) {
			const [tryoutRow, attempt] = await Promise.all([
				tryoutRepository.getTryoutPreviewById(input.id),
				tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id),
			]);
			const visibleAttempt = attempt && !attempt.isRevoked ? attempt : null;
			if (!tryoutRow || (tryoutRow.status !== "published" && !visibleAttempt)) {
				throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");
			}

			const { status, ...tryoutData } = tryoutRow;
			return {
				...tryoutData,
				isOpen: isTryoutOpen({ ...tryoutData, status }),
				attemptId: visibleAttempt?.id ?? null,
				attemptNumber: visibleAttempt?.attemptNumber ?? null,
				attemptStatus: visibleAttempt?.status ?? null,
			};
		},

		async getTryout(input: { id: number }, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				tryoutRepository.getTryoutWithSubtestsById(input.id),
				tryoutRepository.getAttemptWithSubtestAttemptsByTryoutIdAndUserId(input.id, caller.id),
			]);
			const hasAttempt = initialAttempt !== undefined && !initialAttempt.isRevoked;
			if (!tryoutData || (tryoutData.status !== "published" && !hasAttempt)) {
				throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");
			}
			if (!hasAttempt) {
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

			if (phase.phase === "finished") {
				return {
					...tryoutData,
					attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: null,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: tryoutData.subtests.length,
					completedSubtests: tryoutData.subtests.length,
				};
			}

			const completedSubtestIds = new Set(
				attempt.subtestAttempts.filter((sa) => sa.status === "finished").map((sa) => sa.subtestId),
			);
			const targetSubtestId = phase.phase === "break" ? phase.nextSubtestId : phase.subtestId;
			const currentSubtest = tryoutData.subtests.find((subtest) => subtest.id === targetSubtestId);

			if (!currentSubtest) {
				return {
					...tryoutData,
					attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: phase.phase === "break" ? phase.breakEndsAt : null,
					autoSubmittedSubtestId: phase.phase === "break" ? phase.autoSubmittedSubtestId : null,
					totalSubtests: tryoutData.subtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			if (phase.phase === "break") {
				return {
					...tryoutData,
					attempt,
					currentSubtest: {
						...currentSubtest,
						questions: [],
						deadline: null,
						status: "not_started" as const,
					},
					overallDeadline: attempt.deadline,
					breakDeadline: phase.breakEndsAt,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: tryoutData.subtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			const rows = await tryoutRepository.getActiveSubtestQuestionsBySubtestIdAndAttemptId(
				currentSubtest.id,
				attempt.id,
			);
			const questions = flattenTryoutQuestions(rows);

			return {
				...tryoutData,
				attempt,
				currentSubtest: {
					...currentSubtest,
					questions,
					deadline: phase.deadline,
					status: "ongoing" as const,
				},
				overallDeadline: attempt.deadline,
				breakDeadline: null,
				autoSubmittedSubtestId: null,
				totalSubtests: tryoutData.subtests.length,
				completedSubtests: completedSubtestIds.size,
			};
		},

		async getAttemptHistory(caller: Session["user"]) {
			const attempts = await tryoutRepository.getAttemptHistoryByUserId(caller.id);
			if (attempts.length === 0) return [];
			const scoringInputs = await tryoutRepository.getSubtestScoringInputsByTryoutIds(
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

		async getWeakestSubtests(input: { level: TryoutLevel }, caller: Session["user"]) {
			const attempts = await tryoutRepository.getAttemptHistoryByUserId(caller.id);
			const recentAttempts = attempts
				.filter((attempt) => attempt.attemptNumber === 1 && isCategoryInLevel(attempt.tryout.category, input.level))
				.slice(0, WEAKEST_SUBTEST_TRYOUT_COUNT);
			if (recentAttempts.length === 0) return { tryoutCount: 0, subtests: [] };

			const scores = await getExportSubtestScores(
				tryoutRepository,
				recentAttempts.map((attempt) => attempt.id),
			);
			const nameById = await getSubtestNames(scores.map((score) => score.subtestId));
			const categoryByAttempt = new Map(recentAttempts.map((attempt) => [attempt.id, attempt.tryout.category]));
			const weakest = rankWeakestSubtests(
				scores.flatMap(({ tryoutAttemptId, subtestId, correctCount, questionCount }) => {
					const name = nameById.get(subtestId);
					const category = categoryByAttempt.get(tryoutAttemptId);
					return name === undefined || category === undefined ? [] : [{ name, category, correctCount, questionCount }];
				}),
				WEAKEST_SUBTEST_LIMIT,
			);
			if (weakest.length === 0) return { tryoutCount: recentAttempts.length, subtests: [] };

			const subjects = await subjectRepository.getSubjectsByCategories(weakest.map((subtest) => subtest.category));
			const matched = weakest.map((subtest) => ({
				subtest,
				subject: matchSubjectByName(
					subtest.name,
					subjects.filter((subject) => subject.category === subtest.category),
				),
			}));
			const isPremium = hasActivePremium(caller.premiumExpiresAt);
			const videos = await subjectRepository.getUnwatchedVideosBySubjectIdsAndUserId(
				matched.flatMap(({ subject }) => (subject ? [subject.id] : [])),
				caller.id,
			);

			return {
				tryoutCount: recentAttempts.length,
				subtests: matched.map(({ subtest, subject }) => {
					const video =
						subject &&
						videos.find(
							(row) =>
								row.subjectId === subject.id && canAccessContent(isPremium, caller.role, subject.order, row.order),
						);
					return {
						...subtest,
						subjectId: subject?.id ?? null,
						video: video ? { contentId: video.contentId, title: video.title } : null,
					};
				}),
			};
		},

		async getWrongQuestions(input: WrongQuestionsInput, caller: Session["user"]) {
			const { limit, backward, cursorId, hasCursor } = decodeIdPage(input, 10);
			const history = await tryoutRepository.getAttemptHistoryByUserId(caller.id);
			const attempts = history.filter((attempt) => isCategoryInLevel(attempt.tryout.category, input.level));
			const attemptIds = attempts.map((attempt) => attempt.id);
			const latestAnswers = selectLatestAnswers(
				attemptIds,
				await tryoutRepository.getExportSubtestScoreDataByAttemptIds(attemptIds),
			);
			const nameById = await getSubtestNames(latestAnswers.map((answer) => answer.subtestId));
			const answers = latestAnswers.map((answer) => ({
				...answer,
				id: answer.questionId,
				subtestName: nameById.get(answer.subtestId) ?? "",
			}));

			const subtests = new Map<string, { name: string; wrongCount: number }>();
			for (const { isCorrect, subtestName } of answers) {
				if (isCorrect) continue;
				const key = subtestNameKey(subtestName);
				const subtest = subtests.get(key);
				subtests.set(key, { name: subtest?.name ?? subtestName, wrongCount: (subtest?.wrongCount ?? 0) + 1 });
			}

			const cursorIndex = answers.findIndex((answer) => answer.id === cursorId);
			if (hasCursor && cursorIndex === -1) throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
			const beyondCursor = !hasCursor
				? answers
				: backward
					? answers.slice(0, cursorIndex).reverse()
					: answers.slice(cursorIndex + 1);
			const subtestKey = input.subtest === undefined ? undefined : subtestNameKey(input.subtest);
			const wrongAnswers = beyondCursor.filter(
				(answer) =>
					!answer.isCorrect && (subtestKey === undefined || subtestNameKey(answer.subtestName) === subtestKey),
			);
			const { items, pageInfo } = buildIdCursorPage(wrongAnswers.slice(0, limit + 1), limit, backward, hasCursor);

			const questions = flattenReviewQuestions(await tryoutRepository.getReviewQuestionsByAttemptAnswers(items));
			const questionById = new Map(questions.map((question) => [question.id, question]));
			const titleByAttempt = new Map(attempts.map((attempt) => [attempt.id, attempt.tryout.title]));
			return {
				items: items.flatMap(({ id, attemptId, subtestName }) => {
					const question = questionById.get(id);
					return question
						? [{ ...question, attemptId, subtestName, tryoutTitle: titleByAttempt.get(attemptId) ?? "" }]
						: [];
				}),
				subtests: [...subtests.values()],
				pageInfo,
			};
		},

		async getAttemptResult(input: { attemptId: number }, caller: Session["user"]) {
			const attempt = await tryoutRepository.getFinishedAttemptResultByIdAndUserId(input.attemptId, caller.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Gagal menemukan pengerjaan tryout.");

			const [scoringInputs, subtestScoreRows, userAttempts] = await Promise.all([
				tryoutRepository.getSubtestScoringInputsByTryoutIds([attempt.tryout.id]),
				getExportSubtestScores(tryoutRepository, [attempt.id]),
				tryoutRepository.getFinishedAttemptsByTryoutIdAndUserId(attempt.tryout.id, caller.id),
			]);
			const countsBySubtestId = new Map(
				subtestScoreRows.map((row) => [
					row.subtestId,
					{ correctCount: row.correctCount, questionCount: row.questionCount },
				]),
			);

			const { status, startsAt, endsAt, ...tryoutInfo } = attempt.tryout;

			return {
				...attempt,
				tryout: { ...tryoutInfo, isOpen: isTryoutOpen({ status, startsAt, endsAt }) },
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
			input: PageInput & { id: number; search?: string; universityId?: number },
			caller: Session["user"],
		) {
			const myRankRow = await tryoutRepository.getRankingByTryoutIdAndUserId(input.id, caller.id);
			if (!myRankRow) {
				const tryoutData = await tryoutRepository.getTryoutById(input.id);
				if (!tryoutData || tryoutData.status === "draft") {
					throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
				}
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

			const [questions, subtestData] = await Promise.all([
				getReviewQuestions(attempt, input.subtestId),
				tryoutRepository.getSubtestNameById(input.subtestId),
			]);
			if (!subtestData) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");

			return {
				tryout: attempt.tryout
					? {
							id: attempt.tryout.id,
							title: attempt.tryout.title,
							category: attempt.tryout.category,
							isOpen: isTryoutOpen(attempt.tryout),
						}
					: { id: 0, title: "", category: "utbk" as const, isOpen: false },
				attemptNumber: attempt.attemptNumber,
				isRetake: attempt.attemptNumber > 1,
				subtest: subtestData,
				questions,
			};
		},

		async startTryout(input: StartTryoutInput, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				tryoutRepository.getTryoutWithSubtestsById(input.id),
				tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			if (tryoutData.status !== "published") {
				throw new DomainError("NOT_FOUND", "Tryout ini sudah ditutup, jadi tidak bisa dimulai.");
			}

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
				existingAttempt.deadline <= now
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

			const [firstSubtest] = tryoutData.subtests;
			if (!firstSubtest) {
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

			const createAttempt = async (tryoutRepository: TryoutRepository, attemptNumber: number) => {
				const newAttempt = await tryoutRepository.createAttemptWithFirstSubtest(
					{
						tryoutId: input.id,
						userId: caller.id,
						attemptNumber,
						submittedImageUrl: null,
						deadline: overallDeadline,
						usedCredit: false,
						usedAccessCode: false,
						accessCodeId: null,
					},
					{ subtestId: firstSubtest.id, deadline: new Date(now.getTime() + firstSubtest.duration * 60_000) },
				);
				if (newAttempt) return { created: true as const, attempt: newAttempt };

				const existing = await tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id);
				if (!existing) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai tryout");
				if (existing.isRevoked) {
					throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
				}
				return { created: false as const, attempt: existing };
			};

			const result = input.retake
				? await withTransaction(async ({ tryoutRepository }) => {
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
						return createAttempt(tryoutRepository, locked.attemptNumber + 1);
					})
				: await createAttempt(tryoutRepository, 1);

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

		async startSubtest(tryoutId: number, subtestId: number, userId: string, now = new Date()) {
			return withErrorFallback("Gagal memulai subtest.", () =>
				withTransaction(async ({ tryoutRepository }) => {
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubtestStartByTryoutIdAndUserId(tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Kamu belum memulai tryout ini");
					setSpanAttributes({ "attempt.id": attempt.id });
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

					const { insertedSubtests, scores } = await applyTimelineMutations(
						tryoutRepository,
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

		saveAnswer(input: SaveAnswerInput, userId: string) {
			return writeInActiveSubtest(
				input,
				userId,
				{
					kind: "answer",
					fields: {
						selectedChoiceId: input.answerType === "choice" ? input.selectedChoiceId : null,
						selectedChoiceIds: input.answerType === "complex" ? input.selectedChoiceIds : null,
						essayAnswer: input.answerType === "essay" ? input.essayAnswer : null,
					},
				},
				"Gagal menyimpan jawaban.",
			);
		},

		toggleRaguRagu(input: { tryoutId: number; questionId: number }, userId: string) {
			return writeInActiveSubtest(input, userId, { kind: "toggleDoubtful" }, "Gagal menyimpan status ragu-ragu.");
		},

		async sweepExpiredAttempts(
			now = new Date(),
		): Promise<{ finalized: number; failedAttemptIds: number[]; failures: { attemptId: number; error: unknown }[] }> {
			const attemptIds = await tryoutRepository.getExpiredOngoingAttemptIds(now, EXPIRED_ATTEMPT_BATCH);
			const failedAttemptIds: number[] = [];
			const failures: { attemptId: number; error: unknown }[] = [];
			let finalized = 0;

			for (const attemptId of attemptIds) {
				try {
					await finalizeAttempt(attemptId, now);
					finalized++;
				} catch (error) {
					failedAttemptIds.push(attemptId);
					failures.push({ attemptId, error });
				}
			}

			return { finalized, failedAttemptIds, failures };
		},

		async submitSubtest(input: { tryoutId: number; subtestId: number }, userId: string, now = new Date()) {
			return withErrorFallback("Gagal menyimpan progres subtest.", () =>
				withTransaction(async ({ tryoutRepository }) => {
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(input.tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					setSpanAttributes({ "attempt.id": attempt.id });
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (!attempt.tryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

					const plan = planSubmitSubtest(toTimelineInput(attempt, attempt.tryout.subtests), input.subtestId, now);
					if (plan.kind === "invalid") throw new DomainError("BAD_REQUEST", "Subtest tidak aktif");
					setSpanAttributes({
						"tryout.completed": plan.kind === "completed",
						"tryout.auto_completed": plan.autoCompletedByTimer,
					});

					const applied =
						plan.mutations.length > 0
							? await applyTimelineMutations(tryoutRepository, attempt.id, plan.mutations, {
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
				withTransaction(async ({ tryoutRepository }) => {
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(input.tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubmissionByTryoutIdAndUserId(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					setSpanAttributes({ "attempt.id": attempt.id });
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (attempt.status === "finished") {
						setSpanAttributes({ "tryout.completed": true });
						return { success: true as const, score: attempt.score ?? 0 };
					}

					setSpanAttributes({
						"tryout.completed": true,
						"tryout.auto_completed": false,
					});

					await tryoutRepository.applyTimelineWrites(attempt.id, {
						...NO_TIMELINE_WRITES,
						insertedSubtests: attempt.tryout
							? planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now).map(
									({ kind: _k, ...subtestAttempt }) => ({ ...subtestAttempt, autoSubmitted: false }),
								)
							: [],
						finishedAttempt: { completedAt: now, autoSubmitted: false },
					});

					const scores = await calculateAndSaveScores(tryoutRepository, attempt.id, {
						category: attempt.tryout?.category,
						tryoutSubtestIds: attempt.tryout?.subtests.map((subtest) => subtest.id),
					});

					return { success: true as const, score: scores.totalScore };
				}),
			);
		},
	};
}

export const tryoutService = createTryoutService({
	tryoutRepository: createTryoutRepository(db),
	subjectRepository: createSubjectRepository(db),
	withTransaction: runInTransaction,
});
