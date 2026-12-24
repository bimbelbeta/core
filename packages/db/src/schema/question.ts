import { defineRelationsPart } from "drizzle-orm";
import { boolean, char, integer, jsonb, text, timestamp, unique } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { QUESTION_TYPES } from "@/schema/enum-values";

export const questionType = app.enum("question_type", QUESTION_TYPES);

export const question = app.table("question", {
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
	type: questionType("type").notNull().default("multiple_choice"),
	// Plain-text content kept for backward compat during Tiptap migration.
	// Migration complete when contentJson/discussionJson are non-null for all rows;
	// at that point content/discussion columns can be dropped.
	content: text("content").notNull(),
	discussion: text("discussion").notNull(),
	contentJson: jsonb("content_json"),
	discussionJson: jsonb("discussion_json"),
	essayCorrectAnswer: text("essay_correct_answer"),
	tags: text("tags").array(),
	createdAt: timestamp("created_at").defaultNow(),
	updatedAt: timestamp("updated_at").defaultNow(),
});

export const questionChoice = app.table(
	"question_choice",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		questionId: integer("question_id")
			.notNull()
			.references(() => question.id, { onDelete: "cascade" }),
		code: char({ length: 1 }).notNull(), // A, B, C...
		content: text().notNull(),
		isCorrect: boolean("is_correct").notNull().default(false),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at").defaultNow(),
	},
	(table) => [unique("question_choice_unique").on(table.questionId, table.code)],
);

export const questionRelations = defineRelationsPart({ question, questionChoice }, (relations) => ({
	question: {
		choices: relations.many.questionChoice({
			from: relations.question.id,
			to: relations.questionChoice.questionId,
		}),
	},
	questionChoice: {
		question: relations.one.question({
			from: relations.questionChoice.questionId,
			to: relations.question.id,
		}),
	},
}));
