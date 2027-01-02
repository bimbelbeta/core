import { question } from "@bimbelbeta/db/schema/question";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import { AdminChoiceSchema } from "@/common/choices";
import { QuestionTypeSchema, SubjectCategorySchema } from "@/common/enums";
import { PageInfoSchema, PaginationInputSchema } from "@/common/pagination";
import { ImageMimeTypeSchema, SimilarQuestionTextSchema } from "@/common/question";
import { MessageResponseSchema } from "@/common/response";
import { oc } from "@/lib/contract-definition";

const QuestionChoiceInputSchema = type({
	content: "string",
	isCorrect: "boolean",
});
const QuestionBaseSchema = createSelectSchema(question)
	.pick(
		"type",
		"content",
		"discussion",
		"contentJson",
		"discussionJson",
		"essayCorrectAnswer",
		"tags",
		"createdAt",
		"updatedAt",
	)
	.merge({
		id: "number",
		tags: "string[] | null",
		contentJson: "unknown",
		discussionJson: "unknown",
	});
const QuestionListItemSchema = type({
	"...": QuestionBaseSchema,
	content: "unknown",
	discussion: "unknown",
});
const QuestionDetailSchema = type({
	"...": createSelectSchema(question)
		.pick("type", "content", "discussion", "essayCorrectAnswer", "tags")
		.merge({ id: "number", tags: "string[] | null" }),
	content: "unknown",
	discussion: "unknown",
});

export const adminQuestionContract = {
	create: oc
		.route({ path: "/admin/questions", method: "POST", tags: ["Admin - Questions"] })
		.input(
			type({
				type: QuestionTypeSchema,
				content: "unknown",
				discussion: "unknown",
				tags: "string[]?",
				essayCorrectAnswer: "string?",
				choices: QuestionChoiceInputSchema.array().optional(),
			}),
		)
		.output(type({ message: "string", id: "number" })),
	list: oc
		.route({ path: "/admin/questions", method: "GET", tags: ["Admin - Questions"] })
		.input(
			type({
				"...": PaginationInputSchema,
				search: "string?",
				"type?": QuestionTypeSchema,
				tag: "string?",
				"category?": SubjectCategorySchema,
				excludeIds: "number[]?",
			}),
		)
		.output(type({ items: QuestionListItemSchema.array(), pageInfo: PageInfoSchema })),
	listSimilar: oc
		.route({ path: "/admin/questions/similar", method: "POST", tags: ["Admin - Questions"] })
		.input(type({ text: SimilarQuestionTextSchema, excludeId: "number?" }))
		.output(type({ items: type({ id: "number", preview: "string", similarity: "number" }, "[]") })),
	find: oc
		.route({ path: "/admin/questions/{id}", method: "GET", tags: ["Admin - Questions"] })
		.input(type({ id: "number" }))
		.output(type({ question: QuestionDetailSchema, choices: AdminChoiceSchema.array() })),
	update: oc
		.route({ path: "/admin/questions/{id}", method: "PATCH", tags: ["Admin - Questions"] })
		.input(
			type({
				id: "number",
				"type?": QuestionTypeSchema,
				content: "unknown",
				discussion: "unknown",
				tags: "string[]?",
				"essayCorrectAnswer?": "string | null",
				choices: type({ "id?": "number", content: "string", isCorrect: "boolean" }, "[]").optional(),
			}),
		)
		.output(MessageResponseSchema),
	remove: oc
		.route({ path: "/admin/questions/{id}", method: "DELETE", tags: ["Admin - Questions"] })
		.input(type({ id: "number" }))
		.output(MessageResponseSchema),
	listImages: oc
		.route({ path: "/admin/questions/images", method: "GET", tags: ["Admin - Questions"] })
		.input(
			type({
				"...": PaginationInputSchema,
				search: "string?",
			}),
		)
		.output(
			type({
				items: type(
					{
						url: "string",
						questionId: "number",
						questionPreview: "string",
						createdAt: "Date | null",
					},
					"[]",
				),
				pageInfo: PageInfoSchema,
			}),
		),
	createImageUpload: oc
		.route({ path: "/admin/questions/images/uploads", method: "POST", tags: ["Admin - Questions"] })
		.input(
			type({
				name: "0 < string <= 255",
				type: ImageMimeTypeSchema,
				size: "0 < number.integer <= 5242880",
			}),
		)
		.output(type({ uploadUrl: "string", url: "string" })),
	createChoice: oc
		.route({ path: "/admin/questions/{questionId}/choices", method: "POST", tags: ["Admin - Questions"] })
		.input(type({ questionId: "number", content: "string", isCorrect: "boolean" }))
		.output(type({ message: "string", id: "number" })),
	updateChoice: oc
		.route({ path: "/admin/questions/choices/{id}", method: "PATCH", tags: ["Admin - Questions"] })
		.input(type({ id: "number", content: "string?", isCorrect: "boolean?" }))
		.output(MessageResponseSchema),
	removeChoice: oc
		.route({ path: "/admin/questions/choices/{id}", method: "DELETE", tags: ["Admin - Questions"] })
		.input(type({ id: "number" }))
		.output(MessageResponseSchema),
};
