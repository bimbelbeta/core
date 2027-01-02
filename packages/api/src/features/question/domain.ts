import type { QuestionType } from "@bimbelbeta/contract/common/enums";

export const CHOICE_CODES = ["A", "B", "C", "D", "E", "F", "G"] as const;

/**
 * Similarity is the share of distinct words two questions have in common, from 0 to 1.
 * Drafts under `minWords` are mostly stock phrases such as "Perhatikan gambar di bawah ini".
 */
export const SIMILAR_QUESTIONS = { minSimilarity: 0.65, minWords: 6, limit: 3 } as const;

export type ImageUpload = {
	uploadUrl: string;
	url: string;
};

/** The port an object storage vendor must satisfy to accept question image uploads. */
export type ImageStorage = {
	createUpload(key: string, contentType: string): ImageUpload;
};

export function buildImageKey(id: string, fileName: string) {
	const slug = fileName
		.normalize("NFD")
		.replaceAll(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replaceAll(/[^a-z0-9.]+/g, "-")
		.replaceAll(/^-+|-+$/g, "");
	return slug ? `${id}-${slug}` : id;
}

export type QuestionValidation =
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

export const QUESTION_VALIDATION_MESSAGES: Record<QuestionValidation["status"], string> = {
	too_few_choices: "Soal pilihan ganda harus memiliki minimal 2 pilihan",
	too_many_choices: "Maksimal 7 pilihan jawaban",
	incorrect_choice_count: "Soal pilihan ganda harus memiliki tepat 1 pilihan yang benar",
	too_few_complex_choices: "Soal pilihan ganda kompleks harus memiliki minimal 2 pernyataan",
	complex_no_correct_choice: "Pilihan ganda kompleks harus memiliki minimal satu jawaban benar",
	essay_has_choices: "Soal essay tidak boleh memiliki pilihan jawaban",
};

export function validateQuestion(input: {
	type: QuestionType;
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

export function hasInvalidChoiceIds(
	choices: {
		id?: number;
		content: string;
		isCorrect: boolean;
	}[],
	existingChoices: { id: number; isCorrect: boolean }[],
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

export function didChoicesAffectScoring(
	incomingChoices:
		| {
				id?: number;
				content: string;
				isCorrect: boolean;
		  }[]
		| undefined,
	existingChoices: { id: number; isCorrect: boolean }[],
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
