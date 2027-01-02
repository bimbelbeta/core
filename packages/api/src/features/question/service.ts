import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import type { FeatureFlags } from "@bimbelbeta/contract/common/feature-flags";
import { db } from "@bimbelbeta/db";
import { computeRecalculatedScores } from "@/features/tryout/domain";
import { createTryoutRepository } from "@/features/tryout/repository";
import { normalizeQuestionContent, readTiptapContent } from "@/lib/content-utils";
import { DomainError } from "@/lib/domain-error";
import {
	buildIdCursorPage,
	buildStringIdCursorPage,
	decodeIdPage,
	decodeStringIdPage,
	encodeCursor,
} from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import {
	buildImageKey,
	CHOICE_CODES,
	didChoicesAffectScoring,
	hasInvalidChoiceIds,
	QUESTION_VALIDATION_MESSAGES,
	SIMILAR_QUESTIONS,
	validateQuestion,
} from "./domain";
import type { ImageStorage } from "./domain";
import { createS3ClientFromEnv, createS3ImageStorage } from "./providers/s3";
import { createQuestionRepository, runQuestionTransaction } from "./repository";
import type {
	ChoiceRow,
	QuestionRepository,
	QuestionRow,
	QuestionTransaction,
	QuestionTryoutRepository,
} from "./repository";

type ListQuestionsInput = PageInput & {
	search?: string;
	type?: QuestionRow["type"];
	tag?: string;
	category?: string;
	excludeIds?: number[];
};
type CreateQuestionInput = {
	type: QuestionRow["type"];
	content: unknown;
	discussion: unknown;
	tags?: string[];
	essayCorrectAnswer?: string;
	choices?: {
		content: string;
		isCorrect: boolean;
	}[];
};
type UpdateQuestionInput = {
	id: number;
	type?: QuestionRow["type"];
	content: unknown;
	discussion: unknown;
	tags?: string[];
	essayCorrectAnswer?: string | null;
	choices?: {
		id?: number;
		content: string;
		isCorrect: boolean;
	}[];
};
async function reconcileChoices(
	questionRepository: QuestionRepository,
	questionId: number,
	choices: {
		id?: number;
		content: string;
		isCorrect: boolean;
	}[],
	existingChoices: ChoiceRow[],
) {
	const incomingIds = new Set(
		choices.flatMap((choice) => (choice.id !== undefined && choice.id > 0 ? [choice.id] : [])),
	);
	const toDelete = existingChoices.flatMap((choice) => (incomingIds.has(choice.id) ? [] : [choice.id]));
	if (toDelete.length > 0) await questionRepository.deleteChoices(toDelete);
	const toUpdate: { id: number; code: string; content: string; isCorrect: boolean }[] = [];
	const toCreate: { questionId: number; code: string; content: string; isCorrect: boolean }[] = [];
	for (const [index, { id, content, isCorrect }] of choices.entries()) {
		const code = CHOICE_CODES[index];
		if (!code) break;
		if (id === undefined || id <= 0) {
			toCreate.push({ questionId, code, content, isCorrect });
			continue;
		}
		const existing = existingChoices.find((choice) => choice.id === id);
		if (existing && (existing.code !== code || existing.content !== content || existing.isCorrect !== isCorrect)) {
			toUpdate.push({ id, code, content, isCorrect });
		}
	}
	if (toUpdate.length > 0) await questionRepository.updateChoices(toUpdate);
	if (toCreate.length > 0) await questionRepository.createChoices(toCreate);
}

const noopQuestionTryoutRepository: QuestionTryoutRepository = {
	getAffectedTryoutIdsByQuestionId: async () => [],
	getAffectedTryoutIdsByChoiceId: async () => [],
	getRecalculationScoringDataByTryoutIds: async () => undefined,
	updateBatchAttemptScores: async () => {},
};

async function recalculateTryoutScores(tryoutRepository: QuestionTryoutRepository, tryoutIds: number[]) {
	if (tryoutIds.length === 0) return;
	const data = await tryoutRepository.getRecalculationScoringDataByTryoutIds(tryoutIds);
	if (!data) return;
	const { subtestUpdates, attemptUpdates } = computeRecalculatedScores(data);
	await tryoutRepository.updateBatchAttemptScores(subtestUpdates, attemptUpdates);
}

export type QuestionServiceDependencies = {
	questionRepository: QuestionRepository;
	imageStorage: ImageStorage;
	tryoutRepository?: QuestionTryoutRepository;
	featureFlags?: Pick<FeatureFlags, "directImageUpload">;
	withTransaction?: <T>(fn: (tx: QuestionTransaction) => Promise<T>) => Promise<T>;
};

export function createQuestionService({
	questionRepository,
	imageStorage,
	tryoutRepository = noopQuestionTryoutRepository,
	featureFlags = FEATURE_FLAGS,
	withTransaction = (fn) =>
		questionRepository.transaction((questionRepository) => fn({ questionRepository, tryoutRepository })),
}: QuestionServiceDependencies) {
	return {
		async createQuestion(input: CreateQuestionInput) {
			const invalid = validateQuestion(input);
			if (invalid) throw new DomainError("BAD_REQUEST", QUESTION_VALIDATION_MESSAGES[invalid.status]);
			const content = normalizeQuestionContent(input);
			return await questionRepository.transaction(async (questionRepository) => {
				const created = await questionRepository.createQuestion({
					type: input.type,
					content: content.contentText,
					contentJson: content.contentJson,
					discussion: content.discussionText,
					discussionJson: content.discussionJson,
					tags: input.tags ?? [],
					essayCorrectAnswer: input.essayCorrectAnswer,
				});
				if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat soal");
				if ((input.type === "multiple_choice" || input.type === "multiple_choice_complex") && input.choices) {
					await questionRepository.createChoices(
						input.choices.map((choice, index) => ({
							questionId: created.id,
							code: CHOICE_CODES[index] || "A",
							content: choice.content,
							isCorrect: choice.isCorrect,
						})),
					);
				}
				return { id: created.id };
			});
		},
		async getQuestions(input: ListQuestionsInput) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 10);
			const rows = await questionRepository.getQuestions({
				limit,
				backward: isBackward,
				cursorId,
				search: input.search,
				type: input.type,
				tag: input.tag,
				category: input.category,
				excludeIds: input.excludeIds,
			});
			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);
			return {
				items: items.map((row) => ({
					...row,
					content: readTiptapContent(row.content, typeof row.content === "string" ? row.content : ""),
				})),
				pageInfo,
			};
		},
		async getSimilarQuestions(input: { text: string; excludeId?: number }) {
			return await questionRepository.getSimilarQuestions({ ...input, ...SIMILAR_QUESTIONS });
		},
		async updateQuestion(input: UpdateQuestionInput) {
			const content = normalizeQuestionContent(input);
			await withTransaction(async ({ questionRepository, tryoutRepository }) => {
				const existing = await questionRepository.getQuestionById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan");
				const type = input.type ?? existing.type;
				const isTypeChange = type !== existing.type;
				const essayCorrectAnswer =
					type === "essay"
						? input.essayCorrectAnswer === undefined
							? isTypeChange
								? null
								: existing.essayCorrectAnswer
							: input.essayCorrectAnswer
						: null;
				if (input.choices !== undefined || isTypeChange) {
					const invalid = validateQuestion({ type, choices: input.choices });
					if (invalid) throw new DomainError("BAD_REQUEST", QUESTION_VALIDATION_MESSAGES[invalid.status]);
				}
				const existingChoices =
					type === "essay" || input.choices !== undefined
						? await questionRepository.getChoicesByQuestionId(input.id)
						: [];
				if (input.choices && hasInvalidChoiceIds(input.choices, existingChoices)) {
					throw new DomainError("BAD_REQUEST", "Pilihan jawaban tidak sesuai dengan soal");
				}
				const updated = await questionRepository.updateQuestion(input.id, {
					type,
					content: content.contentText,
					contentJson: content.contentJson,
					discussion: content.discussionText,
					discussionJson: content.discussionJson,
					essayCorrectAnswer,
					tags: input.tags ?? existing.tags,
				});
				if (!updated) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan");
				if (type === "essay") {
					if (existingChoices.length > 0) {
						await questionRepository.deleteChoices(existingChoices.map((choice) => choice.id));
					}
				} else if (input.choices !== undefined) {
					await reconcileChoices(questionRepository, input.id, input.choices, existingChoices);
				}

				const essayKeyChanged =
					type === "essay" && (existing.essayCorrectAnswer ?? null) !== (essayCorrectAnswer ?? null);
				const choicesChanged = type !== "essay" && didChoicesAffectScoring(input.choices, existingChoices);
				if (isTypeChange || essayKeyChanged || choicesChanged) {
					const tryoutIds = await tryoutRepository.getAffectedTryoutIdsByQuestionId(input.id);
					await recalculateTryoutScores(tryoutRepository, tryoutIds);
				}
			});
		},
		async removeQuestion(input: { id: number }) {
			await withTransaction(async ({ questionRepository, tryoutRepository }) => {
				const tryoutIds = await tryoutRepository.getAffectedTryoutIdsByQuestionId(input.id);
				const removed = await questionRepository.deleteQuestion(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan");
				await recalculateTryoutScores(tryoutRepository, tryoutIds);
			});
		},
		async getQuestionImages(input: PageInput & { search?: string }) {
			if (input.limit !== undefined && (!Number.isSafeInteger(input.limit) || input.limit < 1)) {
				throw new DomainError("BAD_REQUEST", "Batas jumlah gambar harus berupa bilangan bulat positif");
			}
			if (input.after !== undefined && input.before !== undefined) {
				throw new DomainError("BAD_REQUEST", "Kursor sebelum dan sesudah tidak boleh digunakan bersamaan");
			}
			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input, 10);
			const cursor = input.after ?? input.before;
			if (cursor !== undefined && (!cursorId || cursorId.includes("\0") || encodeCursor(cursorId) !== cursor)) {
				throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
			}
			const rows = await questionRepository.getQuestionImages({
				limit,
				backward,
				cursorId,
				search: input.search?.trim(),
			});
			return buildStringIdCursorPage(rows, limit, backward, hasCursor, "url");
		},
		async createChoice(input: { questionId: number; content: string; isCorrect: boolean }) {
			return await withTransaction(async ({ questionRepository, tryoutRepository }) => {
				const parentQuestion = await questionRepository.getQuestionById(input.questionId);
				if (!parentQuestion) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan");
				const usedCodes = new Set(
					(await questionRepository.getChoicesByQuestionId(input.questionId)).map((choice) => choice.code),
				);
				const nextCode = CHOICE_CODES.find((code) => !usedCodes.has(code));
				if (!nextCode) throw new DomainError("BAD_REQUEST", "Maksimal pilihan tercapai (7 pilihan)");
				const created = await questionRepository.createChoice({
					questionId: input.questionId,
					code: nextCode,
					content: input.content,
					isCorrect: input.isCorrect,
				});
				if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat pilihan jawaban");
				const tryoutIds = await tryoutRepository.getAffectedTryoutIdsByQuestionId(input.questionId);
				await recalculateTryoutScores(tryoutRepository, tryoutIds);
				return { id: created.id };
			});
		},
		async updateChoice(input: { id: number; content?: string; isCorrect?: boolean }) {
			await withTransaction(async ({ questionRepository, tryoutRepository }) => {
				const existing = await questionRepository.getChoiceById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Pilihan jawaban tidak ditemukan");
				const updateData: {
					content?: string;
					isCorrect?: boolean;
				} = {};
				if (input.content !== undefined) updateData.content = input.content;
				if (input.isCorrect !== undefined && input.isCorrect !== existing.isCorrect) {
					const parentQuestion = await questionRepository.getQuestionById(existing.questionId);
					if (parentQuestion?.type === "multiple_choice") {
						const siblings = await questionRepository.getChoicesByQuestionId(existing.questionId);
						const nextCorrectCount = siblings.filter((choice) =>
							choice.id === existing.id ? input.isCorrect : choice.isCorrect,
						).length;
						if (nextCorrectCount !== 1) {
							throw new DomainError("BAD_REQUEST", QUESTION_VALIDATION_MESSAGES.incorrect_choice_count);
						}
					}
					updateData.isCorrect = input.isCorrect;
				} else if (input.isCorrect !== undefined) {
					updateData.isCorrect = input.isCorrect;
				}
				if (Object.keys(updateData).length === 0) return;
				const updated = await questionRepository.updateChoice(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Pilihan jawaban tidak ditemukan");
				if (input.isCorrect !== undefined && input.isCorrect !== existing.isCorrect) {
					const tryoutIds = await tryoutRepository.getAffectedTryoutIdsByQuestionId(existing.questionId);
					await recalculateTryoutScores(tryoutRepository, tryoutIds);
				}
			});
		},
		async removeChoice(input: { id: number }) {
			await withTransaction(async ({ questionRepository, tryoutRepository }) => {
				const existing = await questionRepository.getChoiceById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Pilihan jawaban tidak ditemukan");
				const parentQuestion = await questionRepository.getQuestionById(existing.questionId);
				if (parentQuestion) {
					const siblings = await questionRepository.getChoicesByQuestionId(existing.questionId);
					const remaining = siblings.filter((choice) => choice.id !== existing.id);
					const invalid = validateQuestion({ type: parentQuestion.type, choices: remaining });
					if (invalid) throw new DomainError("BAD_REQUEST", QUESTION_VALIDATION_MESSAGES[invalid.status]);
				}
				const tryoutIds = await tryoutRepository.getAffectedTryoutIdsByChoiceId(input.id);
				const removed = await questionRepository.deleteChoice(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Pilihan jawaban tidak ditemukan");
				await recalculateTryoutScores(tryoutRepository, tryoutIds);
			});
		},
		async getQuestion(input: { id: number }) {
			const [row, choices] = await Promise.all([
				questionRepository.getQuestionById(input.id),
				questionRepository.getChoicesByQuestionId(input.id),
			]);
			if (!row) throw new DomainError("NOT_FOUND", "Soal tidak ditemukan");
			return {
				question: {
					id: row.id,
					type: row.type,
					content: readTiptapContent(row.contentJson, row.content),
					discussion: readTiptapContent(row.discussionJson, row.discussion),
					essayCorrectAnswer: row.essayCorrectAnswer,
					tags: row.tags,
				},
				choices,
			};
		},
		createImageUpload(input: { name: string }) {
			if (!featureFlags.directImageUpload) {
				throw new DomainError("FORBIDDEN", "Unggah gambar langsung sedang dinonaktifkan");
			}
			return imageStorage.createUpload(buildImageKey(crypto.randomUUID(), input.name));
		},
	};
}
export const questionService = createQuestionService({
	questionRepository: createQuestionRepository(db),
	imageStorage: createS3ImageStorage(createS3ClientFromEnv),
	tryoutRepository: createTryoutRepository(db),
	withTransaction: runQuestionTransaction,
});
