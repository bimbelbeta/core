import { describe, expect, test } from "bun:test";
import { parseQuestionSnapshot, serializeQuestionSnapshot } from "./question-clipboard";

const snapshot = {
	type: "multiple_choice_complex" as const,
	content: { type: "doc", content: [] },
	discussion: { type: "doc", content: [] },
	essayCorrectAnswer: "",
	tags: ["aljabar"],
	choices: [
		{ content: "Pernyataan 1", isCorrect: true },
		{ content: "Pernyataan 2", isCorrect: false },
	],
};

describe("question clipboard", () => {
	test("round-trips a copied question", () => {
		expect(parseQuestionSnapshot(serializeQuestionSnapshot(snapshot))).toEqual(snapshot);
	});

	test("rejects text that is not a copied question", () => {
		expect(parseQuestionSnapshot("teks biasa")).toBeUndefined();
		expect(parseQuestionSnapshot(JSON.stringify({ kind: "lain", question: snapshot }))).toBeUndefined();
		expect(
			parseQuestionSnapshot(JSON.stringify({ kind: "bimbelbeta/question", question: { type: "x" } })),
		).toBeUndefined();
	});
});
