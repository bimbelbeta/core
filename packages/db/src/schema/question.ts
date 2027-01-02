import { defineRelationsPart, sql } from "drizzle-orm";
import { boolean, char, customType, index, integer, jsonb, text, timestamp, unique } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { QUESTION_TYPES } from "@/schema/enum-values";

export const questionType = app.enum("question_type", QUESTION_TYPES);

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

/** Every readable string in a Tiptap document, in document order: text nodes and the LaTeX source of formulas. */
export const QUESTION_TEXT_PATH =
	'strict $.** ? (@.type() == "object").keyvalue() ? (@.key == "text" || @.key == "latex").value';

export const question = app.table(
	"question",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		type: questionType("type").notNull().default("multiple_choice"),
		// Plain-text content kept for backward compat during Tiptap migration.
		// Migration complete when contentJson/discussionJson are non-null for all rows;
		// at that point content/discussion columns can be dropped.
		content: text("content").notNull(),
		discussion: text("discussion").notNull(),
		contentJson: jsonb("content_json"),
		discussionJson: jsonb("discussion_json"),
		// The distinct words of the content, stored because extracting them per search takes over a second on 20,000 rows.
		contentWords: tsvector("content_words").generatedAlwaysAs(
			sql`strip(CASE WHEN jsonb_typeof(content_json) = 'object' THEN jsonb_to_tsvector('simple', jsonb_path_query_array(content_json, '${sql.raw(QUESTION_TEXT_PATH)}'), '["string"]') ELSE to_tsvector('simple', content) END)`,
		),
		essayCorrectAnswer: text("essay_correct_answer"),
		tags: text("tags").array(),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at").defaultNow(),
	},
	(table) => [
		index("idx_question_content_words").using("gin", table.contentWords),
		index("idx_question_tags").using("gin", table.tags),
	],
);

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
