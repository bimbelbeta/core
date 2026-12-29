import { defineRelationsPart, sql } from "drizzle-orm";
import {
	boolean,
	check,
	index,
	integer,
	jsonb,
	numeric,
	primaryKey,
	text,
	timestamp,
	unique,
} from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { user } from "@/schema/auth";
import type { QUESTION_ORDERS } from "@/schema/enum-values";
import { TRYOUT_ATTEMPT_STATUSES, TRYOUT_CATEGORIES, TRYOUT_STATUSES } from "@/schema/enum-values";
import { question, questionChoice } from "@/schema/question";

/*
  Tryout & Subtests
 */
export const tryoutCategory = app.enum("tryout_category", TRYOUT_CATEGORIES);
export const tryoutStatus = app.enum("tryout_status", TRYOUT_STATUSES);

export const tryout = app.table(
	"tryout",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		title: text().notNull(),
		description: text(),
		passingGrade: integer("passing_grade").notNull().default(600),
		category: tryoutCategory("category").notNull().default("utbk"),
		status: tryoutStatus("status").notNull().default("draft"),
		startsAt: timestamp("starts_at"),
		endsAt: timestamp("ends_at"),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index("idx_tryout_status_starts_at").on(table.status, table.startsAt),
		index("idx_tryout_status_category_starts_at").on(table.status, table.category, table.startsAt),
	],
);

export const tryoutAccessCode = app.table(
	"tryout_access_code",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		tryoutId: integer("tryout_id")
			.notNull()
			.references(() => tryout.id, { onDelete: "cascade" }),
		codeHash: text("code_hash").notNull(),
		codePreview: text("code_preview").notNull(),
		label: text(),
		isActive: boolean("is_active").notNull().default(true),
		expiresAt: timestamp("expires_at"),
		maxUses: integer("max_uses"),
		usedCount: integer("used_count").notNull().default(0),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index("idx_tryout_access_code_tryout_id").on(table.tryoutId),
		unique("uq_tryout_access_code_hash").on(table.tryoutId, table.codeHash),
	],
);

export const tryoutSubtest = app.table(
	"tryout_subtest",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		tryoutId: integer("tryout_id")
			.notNull()
			.references(() => tryout.id, { onDelete: "cascade" }),
		name: text().notNull(),
		description: text(),
		duration: integer().notNull(),
		questionOrder: text("question_order").$type<(typeof QUESTION_ORDERS)[number]>().notNull().default("sequential"),
		order: integer().notNull().default(1),
		scoringMap: jsonb("scoring_map").$type<Record<string, number>>(),
	},
	(table) => [unique("tryout_subtest_order").on(table.tryoutId, table.order)],
);

/*
  Linking Questions to Subtests
*/
export const tryoutSubtestQuestion = app.table(
	"tryout_subtest_question",
	{
		subtestId: integer("subtest_id")
			.notNull()
			.references(() => tryoutSubtest.id, { onDelete: "cascade" }),
		questionId: integer("question_id")
			.notNull()
			.references(() => question.id, { onDelete: "cascade" }),
		order: integer().default(1),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at").defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.subtestId, table.questionId] }),
		index("idx_tryout_subtest_question_subtest_order").on(table.subtestId, table.order),
		index("idx_tryout_subtest_question_question_id").on(table.questionId),
	],
);

/*
  Attempts & User Answers
*/
export const tryoutAttemptStatus = app.enum("tryout_attempt_status", TRYOUT_ATTEMPT_STATUSES);

export const tryoutAttempt = app.table(
	"tryout_attempt",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		tryoutId: integer("tryout_id")
			.notNull()
			.references(() => tryout.id, { onDelete: "restrict" }),
		attemptNumber: integer("attempt_number").notNull().default(1),
		startedAt: timestamp("started_at").notNull().defaultNow(),
		deadline: timestamp("deadline").notNull(),
		completedAt: timestamp("completed_at"),
		breakEndsAt: timestamp("break_ends_at"),
		status: tryoutAttemptStatus("status").notNull().default("ongoing"),
		score: numeric("score", { precision: 10, scale: 2, mode: "number" }),
		submittedImageUrl: text("submitted_image_url"),
		isRevoked: boolean("is_revoked").notNull().default(false),
		usedCredit: boolean("used_credit").notNull().default(false),
		usedAccessCode: boolean("used_access_code").notNull().default(false),
		accessCodeId: integer("access_code_id").references(() => tryoutAccessCode.id, { onDelete: "set null" }),
	},
	(table) => [
		unique("user_tryout_attempt_number").on(table.userId, table.tryoutId, table.attemptNumber),
		index("idx_tryout_attempt_tryout_id").on(table.tryoutId),
		index("idx_tryout_attempt_status_deadline").on(table.status, table.deadline),
		index("idx_tryout_attempt_user_status_started_at").on(table.userId, table.status, table.startedAt),
		index("idx_tryout_attempt_official_rank")
			.on(table.tryoutId, table.score.desc(), table.completedAt, table.id)
			.where(
				sql`${table.attemptNumber} = 1 AND ${table.status} = 'finished' AND ${table.score} IS NOT NULL AND ${table.isRevoked} = false`,
			),
	],
);

export const tryoutSubtestAttempt = app.table(
	"tryout_subtest_attempt",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		tryoutAttemptId: integer("tryout_attempt_id")
			.notNull()
			.references(() => tryoutAttempt.id, { onDelete: "cascade" }),
		subtestId: integer("subtest_id")
			.notNull()
			.references(() => tryoutSubtest.id, { onDelete: "cascade" }),
		startedAt: timestamp("started_at").notNull().defaultNow(),
		completedAt: timestamp("completed_at"),
		deadline: timestamp("deadline").notNull(),
		status: tryoutAttemptStatus("status").notNull().default("ongoing"),
		score: numeric("score", { precision: 10, scale: 2, mode: "number" }),
		autoSubmitted: boolean("auto_submitted").notNull().default(false),
	},
	(table) => [
		unique("user_tryout_subtest_attempt").on(table.tryoutAttemptId, table.subtestId),
		index("idx_tryout_subtest_attempt_subtest_id").on(table.subtestId),
		index("idx_tryout_subtest_attempt_attempt_status").on(table.tryoutAttemptId, table.status),
	],
);

export const tryoutUserAnswer = app.table(
	"tryout_user_answer",
	{
		attemptId: integer("attempt_id")
			.notNull()
			.references(() => tryoutAttempt.id, { onDelete: "cascade" }),
		questionId: integer("question_id")
			.notNull()
			.references(() => question.id, { onDelete: "cascade" }),
		selectedChoiceId: integer("selected_choice_id").references(() => questionChoice.id, { onDelete: "set null" }),
		selectedChoiceIds: integer("selected_choice_ids").array(),
		essayAnswer: text("essay_answer"),
		isDoubtful: boolean("is_doubtful").notNull().default(false),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at").defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.attemptId, table.questionId] }),
		check(
			"tryout_user_answer_single_kind",
			sql`num_nonnulls(${table.selectedChoiceId}, ${table.selectedChoiceIds}, ${table.essayAnswer}) <= 1`,
		),
	],
);

export const tryoutRelations = defineRelationsPart(
	{
		tryout,
		tryoutAccessCode,
		tryoutSubtest,
		tryoutSubtestQuestion,
		tryoutAttempt,
		tryoutSubtestAttempt,
		tryoutUserAnswer,
		user,
		question,
		questionChoice,
	},
	(relations) => ({
		tryout: {
			subtests: relations.many.tryoutSubtest({
				from: relations.tryout.id,
				to: relations.tryoutSubtest.tryoutId,
			}),
			attempts: relations.many.tryoutAttempt({
				from: relations.tryout.id,
				to: relations.tryoutAttempt.tryoutId,
			}),
			accessCodes: relations.many.tryoutAccessCode({
				from: relations.tryout.id,
				to: relations.tryoutAccessCode.tryoutId,
			}),
		},
		tryoutAccessCode: {
			tryout: relations.one.tryout({
				from: relations.tryoutAccessCode.tryoutId,
				to: relations.tryout.id,
			}),
			attempts: relations.many.tryoutAttempt({
				from: relations.tryoutAccessCode.id,
				to: relations.tryoutAttempt.accessCodeId,
			}),
		},
		tryoutSubtest: {
			tryout: relations.one.tryout({
				from: relations.tryoutSubtest.tryoutId,
				to: relations.tryout.id,
			}),
			questions: relations.many.tryoutSubtestQuestion({
				from: relations.tryoutSubtest.id,
				to: relations.tryoutSubtestQuestion.subtestId,
			}),
		},
		tryoutSubtestQuestion: {
			subtest: relations.one.tryoutSubtest({
				from: relations.tryoutSubtestQuestion.subtestId,
				to: relations.tryoutSubtest.id,
			}),
			question: relations.one.question({
				from: relations.tryoutSubtestQuestion.questionId,
				to: relations.question.id,
			}),
		},
		tryoutAttempt: {
			tryout: relations.one.tryout({
				from: relations.tryoutAttempt.tryoutId,
				to: relations.tryout.id,
			}),
			user: relations.one.user({
				from: relations.tryoutAttempt.userId,
				to: relations.user.id,
			}),
			accessCode: relations.one.tryoutAccessCode({
				from: relations.tryoutAttempt.accessCodeId,
				to: relations.tryoutAccessCode.id,
			}),
			subtestAttempts: relations.many.tryoutSubtestAttempt({
				from: relations.tryoutAttempt.id,
				to: relations.tryoutSubtestAttempt.tryoutAttemptId,
			}),
			userAnswers: relations.many.tryoutUserAnswer({
				from: relations.tryoutAttempt.id,
				to: relations.tryoutUserAnswer.attemptId,
			}),
		},
		tryoutSubtestAttempt: {
			tryoutAttempt: relations.one.tryoutAttempt({
				from: relations.tryoutSubtestAttempt.tryoutAttemptId,
				to: relations.tryoutAttempt.id,
			}),
			subtest: relations.one.tryoutSubtest({
				from: relations.tryoutSubtestAttempt.subtestId,
				to: relations.tryoutSubtest.id,
			}),
		},
		tryoutUserAnswer: {
			attempt: relations.one.tryoutAttempt({
				from: relations.tryoutUserAnswer.attemptId,
				to: relations.tryoutAttempt.id,
			}),
			question: relations.one.question({
				from: relations.tryoutUserAnswer.questionId,
				to: relations.question.id,
			}),
			selectedChoice: relations.one.questionChoice({
				from: relations.tryoutUserAnswer.selectedChoiceId,
				to: relations.questionChoice.id,
			}),
		},
	}),
);
