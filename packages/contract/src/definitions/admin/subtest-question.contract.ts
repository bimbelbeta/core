import { question } from "@bimbelbeta/db/schema/question";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import { MessageResponseSchema } from "@/common/response";
import { oc } from "@/lib/contract-definition";

const QuestionSummarySchema = type({
	"...": createSelectSchema(question).pick("type", "contentJson").merge({ id: "number" }),
	content: "unknown",
	"contentJson?": "unknown",
});

export const adminSubtestQuestionContract = {
	list: oc
		.route({ path: "/admin/tryouts/subtests/{subtestId}/questions", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number" }))
		.output(type({ questions: type({ id: "number", order: "number | null", question: QuestionSummarySchema }, "[]") })),
	addQuestionToSubtest: oc
		.route({ path: "/admin/tryouts/subtests/{subtestId}/questions", method: "POST", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number", questionId: "number", order: "number?" }))
		.output(MessageResponseSchema),
	bulkAddQuestionsToSubtest: oc
		.route({ path: "/admin/tryouts/subtests/{subtestId}/questions/bulk", method: "POST", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number", questionIds: "number[]" }))
		.output(type({ message: "string", addedCount: "number" })),
	reorder: oc
		.route({ path: "/admin/tryouts/subtests/{subtestId}/questions/order", method: "PUT", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number", questionIds: "number[]" }))
		.output(MessageResponseSchema),
	bulkRemoveQuestionsFromSubtest: oc
		.route({ path: "/admin/tryouts/subtests/{subtestId}/questions/bulk", method: "DELETE", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number", questionIds: "number[]" }))
		.output(type({ message: "string", removedCount: "number" })),
	removeQuestionFromSubtest: oc
		.route({ path: "/admin/tryouts/subtests/questions/{questionId}", method: "DELETE", tags: ["Admin - Tryouts"] })
		.input(type({ subtestId: "number", questionId: "number" }))
		.output(MessageResponseSchema),
};
