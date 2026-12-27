import { question } from "@bimbelbeta/db/schema/question";
import { tryout, tryoutAttempt, tryoutSubtest, tryoutUserAnswer } from "@bimbelbeta/db/schema/tryout";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import { ChoiceSchema, ChoiceWithAnswerSchema } from "@/common/choices";
import { QuestionOrderSchema } from "@/common/enums";

export const UserAnswerSchema = createSelectSchema(tryoutUserAnswer)
	.pick("selectedChoiceId", "selectedChoiceIds", "essayAnswer", "isDoubtful")
	.merge({ selectedChoiceIds: "number[] | null" });

const QuestionBaseSchema = createSelectSchema(question)
	.pick("type")
	.merge({ id: "number", content: "Record<string, unknown>" });

const ReviewQuestionBaseSchema = createSelectSchema(question)
	.pick("type", "discussion", "essayCorrectAnswer")
	.merge({ id: "number", content: "Record<string, unknown>" });

export const TryoutQuestionSchema = type({
	"...": QuestionBaseSchema,
	choices: ChoiceSchema.array(),
	userAnswer: UserAnswerSchema,
});

export const ReviewQuestionSchema = type({
	"...": ReviewQuestionBaseSchema,
	discussion: "Record<string, unknown> | null",
	choices: ChoiceWithAnswerSchema.array(),
	userAnswer: UserAnswerSchema,
});

export type TryoutQuestion = typeof TryoutQuestionSchema.infer;
export type ReviewQuestion = typeof ReviewQuestionSchema.infer;

export const TryoutSchema = createSelectSchema(tryout)
	.pick("title", "description", "passingGrade", "category", "status", "startsAt", "endsAt", "createdAt", "updatedAt")
	.merge({
		id: "number",
		startsAt: "Date | null",
		endsAt: "Date | null",
		createdAt: "Date | null",
		updatedAt: "Date | null",
	});

export const SubtestSchema = createSelectSchema(tryoutSubtest)
	.pick("tryoutId", "name", "description", "duration", "order")
	.merge({
		id: "number",
		questionOrder: QuestionOrderSchema,
		scoringMap: "Record<string, number> | null",
	});

export const TryoutSubtestSchema = SubtestSchema.merge({ questionCount: "number" });

export const TryoutAttemptBaseSchema = createSelectSchema(tryoutAttempt)
	.pick(
		"userId",
		"tryoutId",
		"attemptNumber",
		"startedAt",
		"deadline",
		"completedAt",
		"breakEndsAt",
		"status",
		"score",
		"submittedImageUrl",
		"isRevoked",
		"usedCredit",
	)
	.merge({
		id: "number",
		startedAt: "Date",
		deadline: "Date",
		completedAt: "Date | null",
		breakEndsAt: "Date | null",
		score: "number | null",
	});
