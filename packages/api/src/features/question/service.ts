import { db } from "@bimbelbeta/db";
import { createScoringRepository } from "@/features/tryout/scoring.repository";
import { normalizeQuestionContent, readTiptapContent } from "@/lib/content-utils";
import { DomainError } from "@/lib/domain-error";
import {
	buildIdCursorPage,
	buildStringIdCursorPage,
	decodeIdPage,
	decodeStringIdPage,
	encodeCursor,
} from "@/lib/pagination/cursor";
import { type ChoiceRow, createQuestionRepository, type QuestionRepository, type QuestionRow } from "./repository";
import { type QuestionScoringRepository, type QuestionTransaction, runQuestionTransaction } from "./transaction";

const CHOICE_CODES = ["A", "B", "C", "D", "E", "F", "G"] as const;
type ListQuestionsInput = {
	limit?: number;
	before?: string;
	after?: string;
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
type QuestionValidation =
	| {
			status: "too_few_choices";
	  }
	| {
			status: "too_many_choices";
	  }
	| {
			status: "incorrect_choice_count";
	  }
	| {
			status: "too_few_complex_choices";
	  }
	| {
			status: "complex_no_correct_choice";
	  }
	| {
			status: "essay_has_choices";
	  };
const QUESTION_VALIDATION_MESSAGES: Record<QuestionValidation["status"], string> = {
	too_few_choices: "Multiple choice harus memiliki minimal 2 pilihan",
	too_many_choices: "Maksimal 7 pilihan jawaban",
	incorrect_choice_count: "Multiple choice harus memiliki tepat 1 pilihan yang benar",
	too_few_complex_choices: "Pilihan majemuk kompleks harus memiliki minimal 2 pilihan",
	complex_no_correct_choice: "Pilihan ganda kompleks harus memiliki minimal satu jawaban benar",
	essay_has_choices: "Soal essay tidak boleh memiliki pilihan jawaban",
};
function validateQuestion(input: {
	type: QuestionRow["type"];
	choices?: {
		isCorrect: boolean;
	}[];
}): QuestionValidation | null {
	const { choices } = input;
	if (input.type === "multiple_choice") {
		if (!choices || choices.length < 2) return { status: "too_few_choices" };
		if (choices.length > CHOICE_CODES.length) return { status: "too_many_choices" };
		if (choices.filter((choice) => choice.isCorrect).length !== 1) {
			return { status: "incorrect_choice_count" };
		}
	}
	if (input.type === "multiple_choice_complex") {
		if (!choices || choices.length < 2) return { status: "too_few_complex_choices" };
		if (choices.length > CHOICE_CODES.length) return { status: "too_many_choices" };
		if (choices.filter((choice) => choice.isCorrect).length < 1) {
			return { status: "complex_no_correct_choice" };
		}
	}
	if (input.type === "essay" && choices && choices.length > 0) return { status: "essay_has_choices" };
	return null;
}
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
	const toDelete = existingChoices.filter((choice) => !incomingIds.has(choice.id)).map((choice) => choice.id);
	if (toDelete.length > 0) await questionRepository.deleteChoices(toDelete);
	const usedCodes = new Set(
		existingChoices.filter((choice) => incomingIds.has(choice.id)).map((choice) => choice.code),
	);
	for (const choice of choices) {
		if (choice.id !== undefined && choice.id > 0) {
			const existing = existingChoices.find((item) => item.id === choice.id);
			if (existing && (existing.content !== choice.content || existing.isCorrect !== choice.isCorrect)) {
				await questionRepository.updateChoice(choice.id, { content: choice.content, isCorrect: choice.isCorrect });
			}
			continue;
		}
		const nextCode = CHOICE_CODES.find((code) => !usedCodes.has(code));
		if (nextCode) {
			usedCodes.add(nextCode);
			await questionRepository.createChoice({
				questionId,
				code: nextCode,
				content: choice.content,
				isCorrect: choice.isCorrect,
			});
		}
	}
}
function hasInvalidChoiceIds(
	choices: {
		id?: number;
		content: string;
		isCorrect: boolean;
	}[],
	existingChoices: ChoiceRow[],
) {
	const existingIds = new Set(existingChoices.map((choice) => choice.id));
	const receivedIds = new Set<number>();
	return choices.some((choice) => {
		if (choice.id === undefined || choice.id <= 0) return false;
		if (receivedIds.has(choice.id) || !existingIds.has(choice.id)) return true;
		receivedIds.add(choice.id);
		return false;
	});
}
function didChoicesAffectScoring(
	incomingChoices:
		| {
				id?: number;
				content: string;
				isCorrect: boolean;
		  }[]
		| undefined,
	existingChoices: ChoiceRow[],
) {
	if (incomingChoices === undefined) return false;
	const existingById = new Map(existingChoices.map((choice) => [choice.id, choice]));
	const incomingIds = new Set(
		incomingChoices.flatMap((choice) => (choice.id !== undefined && choice.id > 0 ? [choice.id] : [])),
	);
	if (existingChoices.some((choice) => !incomingIds.has(choice.id))) return true;
	return incomingChoices.some((choice) => {
		if (choice.id === undefined || choice.id <= 0) return true;
		return existingById.get(choice.id)?.isCorrect !== choice.isCorrect;
	});
}

const noopQuestionScoring: QuestionScoringRepository = {
	getAffectedTryoutIdsByQuestionId: async () => [],
	getAffectedTryoutIdsByChoiceId: async () => [],
	recalculateTryoutScores: async () => {},
};

export type QuestionServiceDependencies = {
	questionRepository: QuestionRepository;
	scoringRepository?: QuestionScoringRepository;
	withTransaction?: <T>(fn: (tx: QuestionTransaction) => Promise<T>) => Promise<T>;
};

export function createQuestionService({
	questionRepository,
	scoringRepository = noopQuestionScoring,
	withTransaction = (fn) =>
		questionRepository.transaction((questionRepository) => fn({ questionRepository, scoringRepository })),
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
				if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat question");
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
					content: readTiptapContent(row.contentJson, row.content),
					discussion: readTiptapContent(row.discussionJson, row.discussion),
				})),
				pageInfo,
			};
		},
		async updateQuestion(input: UpdateQuestionInput) {
			const content = normalizeQuestionContent(input);
			await withTransaction(async ({ questionRepository, scoringRepository }) => {
				const existing = await questionRepository.getQuestionById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Question tidak ditemukan");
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
					tags: input.tags ?? [],
				});
				if (!updated) throw new DomainError("NOT_FOUND", "Question tidak ditemukan");
				if (type === "essay") {
					if (existingChoices.length > 0)
						await questionRepository.deleteChoices(existingChoices.map((choice) => choice.id));
				} else if (input.choices !== undefined) {
					await reconcileChoices(questionRepository, input.id, input.choices, existingChoices);
				}

				const essayKeyChanged =
					type === "essay" && (existing.essayCorrectAnswer ?? null) !== (essayCorrectAnswer ?? null);
				const choicesChanged = type !== "essay" && didChoicesAffectScoring(input.choices, existingChoices);
				if (isTypeChange || essayKeyChanged || choicesChanged) {
					const tryoutIds = await scoringRepository.getAffectedTryoutIdsByQuestionId(input.id);
					if (tryoutIds.length > 0) await scoringRepository.recalculateTryoutScores(tryoutIds);
				}
			});
		},
		async removeQuestion(input: { id: number }) {
			await withTransaction(async ({ questionRepository, scoringRepository }) => {
				const tryoutIds = await scoringRepository.getAffectedTryoutIdsByQuestionId(input.id);
				const removed = await questionRepository.deleteQuestion(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Question tidak ditemukan");
				if (tryoutIds.length > 0) await scoringRepository.recalculateTryoutScores(tryoutIds);
			});
		},
		async getQuestionImages(input: { limit?: number; after?: string; before?: string; search?: string }) {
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
			return await withTransaction(async ({ questionRepository, scoringRepository }) => {
				const usedCodes = (await questionRepository.getChoicesByQuestionId(input.questionId)).map(
					(choice) => choice.code,
				);
				const nextCode = CHOICE_CODES.find((code) => !usedCodes.includes(code));
				if (!nextCode) throw new DomainError("BAD_REQUEST", "Maksimal pilihan tercapai (7 pilihan)");
				const created = await questionRepository.createChoice({
					questionId: input.questionId,
					code: nextCode,
					content: input.content,
					isCorrect: input.isCorrect,
				});
				if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat choice");
				const tryoutIds = await scoringRepository.getAffectedTryoutIdsByQuestionId(input.questionId);
				if (tryoutIds.length > 0) await scoringRepository.recalculateTryoutScores(tryoutIds);
				return { id: created.id };
			});
		},
		async updateChoice(input: { id: number; content?: string; isCorrect?: boolean }) {
			await withTransaction(async ({ questionRepository, scoringRepository }) => {
				const existing = await questionRepository.getChoiceById(input.id);
				if (!existing) throw new DomainError("NOT_FOUND", "Choice tidak ditemukan");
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
				const updated = await questionRepository.updateChoice(input.id, updateData);
				if (!updated) throw new DomainError("NOT_FOUND", "Choice tidak ditemukan");
				if (input.isCorrect !== undefined && input.isCorrect !== existing.isCorrect) {
					const tryoutIds = await scoringRepository.getAffectedTryoutIdsByQuestionId(existing.questionId);
					if (tryoutIds.length > 0) await scoringRepository.recalculateTryoutScores(tryoutIds);
				}
			});
		},
		async removeChoice(input: { id: number }) {
			await withTransaction(async ({ questionRepository, scoringRepository }) => {
				const tryoutIds = await scoringRepository.getAffectedTryoutIdsByChoiceId(input.id);
				const removed = await questionRepository.deleteChoice(input.id);
				if (!removed) throw new DomainError("NOT_FOUND", "Choice tidak ditemukan");
				if (tryoutIds.length > 0) await scoringRepository.recalculateTryoutScores(tryoutIds);
			});
		},
		async getQuestion(input: { id: number }) {
			const row = await questionRepository.getQuestionById(input.id);
			if (!row) throw new DomainError("NOT_FOUND", "Question tidak ditemukan");
			const choices = await questionRepository.getChoicesByQuestionId(input.id);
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
	};
}
export const questionService = createQuestionService({
	questionRepository: createQuestionRepository(db),
	scoringRepository: createScoringRepository(db),
	withTransaction: runQuestionTransaction,
});
