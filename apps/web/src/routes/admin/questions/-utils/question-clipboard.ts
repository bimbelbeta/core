import { QuestionTypeSchema } from "@bimbelbeta/contract/common/enums";
import { type } from "arktype";

const CLIPBOARD_KIND = "bimbelbeta/question";

const QuestionSnapshotSchema = type({
	type: QuestionTypeSchema,
	"content?": "Record<string, unknown>",
	"discussion?": "Record<string, unknown>",
	essayCorrectAnswer: "string",
	tags: "string[]",
	choices: type({ content: "string", isCorrect: "boolean" }, "[]"),
});

const ClipboardPayloadSchema = type({ kind: `'${CLIPBOARD_KIND}'`, question: QuestionSnapshotSchema });

export type QuestionSnapshot = typeof QuestionSnapshotSchema.infer;

export function serializeQuestionSnapshot(question: QuestionSnapshot) {
	return JSON.stringify({ kind: CLIPBOARD_KIND, question });
}

export function parseQuestionSnapshot(text: string) {
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch {
		return undefined;
	}
	const payload = ClipboardPayloadSchema(parsed);
	return payload instanceof type.errors ? undefined : payload.question;
}
