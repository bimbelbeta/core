import { defineRelationsPart } from "drizzle-orm";
import { boolean, index, integer, jsonb, primaryKey, text, timestamp, unique } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { user } from "@/schema/auth";
import { SUBJECT_CATEGORIES } from "@/schema/enum-values";
import { question } from "@/schema/question";

/*
  Subject (Classes)
*/
export const subjectCategoryEnum = app.enum("subject_category", SUBJECT_CATEGORIES);

export const subject = app.table("subject", {
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
	name: text().notNull(),
	shortName: text("short_name").notNull().unique(),
	description: text(),
	order: integer().notNull().default(1),
	category: subjectCategoryEnum("category").notNull().default("utbk"),
	gradeLevel: integer("grade_level"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/*
  Content Item
*/
export const contentItem = app.table(
	"content_item",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		subjectId: integer("subject_id")
			.notNull()
			.references(() => subject.id, { onDelete: "cascade" }),
		title: text().notNull(),
		order: integer().notNull(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [unique("unique_content_order").on(table.subjectId, table.order)],
);

/*
  Content Components (Optional, max 1 per content)
*/
export const videoMaterial = app.table("video_material", {
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
	contentItemId: integer("content_item_id")
		.notNull()
		.unique()
		.references(() => contentItem.id, { onDelete: "cascade" }),
	videoUrl: text("video_url").notNull(), // YouTube URL
	content: jsonb().notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const noteMaterial = app.table("note_material", {
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
	contentItemId: integer("content_item_id")
		.notNull()
		.unique() // one-to-one
		.references(() => contentItem.id, { onDelete: "cascade" }),
	content: jsonb().notNull(), // Tiptap rich text JSON
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const contentPracticeQuestions = app.table(
	"content_practice_questions",
	{
		contentItemId: integer("content_item_id")
			.notNull()
			.references(() => contentItem.id, { onDelete: "cascade" }),
		questionId: integer("question_id")
			.notNull()
			.references(() => question.id, { onDelete: "cascade" }),
		order: integer().notNull().default(1),
	},
	(table) => [
		// Composite primary key
		primaryKey({ columns: [table.contentItemId, table.questionId] }),
		// Ensure unique order per content
		unique("unique_practice_questions_order").on(table.contentItemId, table.order),
	],
);

/*
  User Progress
*/
export const userProgress = app.table(
	"user_progress",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		contentItemId: integer("content_item_id")
			.notNull()
			.references(() => contentItem.id, { onDelete: "cascade" }),
		videoCompleted: boolean("video_completed").notNull().default(false),
		noteCompleted: boolean("note_completed").notNull().default(false),
		practiceQuestionsCompleted: boolean("practice_questions_completed").notNull().default(false),
		lastViewedAt: timestamp("last_viewed_at").notNull().defaultNow(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [
		// One progress record per user per content
		unique("unique_user_content").on(table.userId, table.contentItemId),
		// Index for queries
		index("idx_user_progress_user").on(table.userId),
		index("idx_user_progress_content").on(table.contentItemId),
	],
);

/*
  Recent Content Views (Keep last 5 per user)
*/
export const recentContentView = app.table(
	"recent_content_view",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		contentItemId: integer("content_item_id")
			.notNull()
			.references(() => contentItem.id, { onDelete: "cascade" }),
		viewedAt: timestamp("viewed_at").notNull().defaultNow(),
	},
	(table) => [index("idx_recent_view_user_time").on(table.userId, table.viewedAt)],
);

/*
  User Subject View (Track which subjects a user has opened)
*/
export const userSubjectView = app.table(
	"user_subject_view",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		subjectId: integer("subject_id")
			.notNull()
			.references(() => subject.id, { onDelete: "cascade" }),
		viewedAt: timestamp("viewed_at").notNull().defaultNow(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [
		unique("unique_user_subject").on(table.userId, table.subjectId),
		index("idx_user_subject_view_user").on(table.userId),
	],
);

/*
  Relations
*/
export const subjectRelations = defineRelationsPart(
	{
		subject,
		contentItem,
		videoMaterial,
		noteMaterial,
		contentPracticeQuestions,
		userProgress,
		recentContentView,
		userSubjectView,
		user,
		question,
	},
	(relations) => ({
		subject: {
			contentItems: relations.many.contentItem({
				from: relations.subject.id,
				to: relations.contentItem.subjectId,
			}),
			userSubjectViews: relations.many.userSubjectView({
				from: relations.subject.id,
				to: relations.userSubjectView.subjectId,
			}),
		},
		contentItem: {
			subject: relations.one.subject({
				from: relations.contentItem.subjectId,
				to: relations.subject.id,
			}),
			videoMaterial: relations.one.videoMaterial({
				from: relations.contentItem.id,
				to: relations.videoMaterial.contentItemId,
			}),
			noteMaterial: relations.one.noteMaterial({
				from: relations.contentItem.id,
				to: relations.noteMaterial.contentItemId,
			}),
			practiceQuestions: relations.many.contentPracticeQuestions({
				from: relations.contentItem.id,
				to: relations.contentPracticeQuestions.contentItemId,
			}),
			userProgress: relations.many.userProgress({
				from: relations.contentItem.id,
				to: relations.userProgress.contentItemId,
			}),
			recentViews: relations.many.recentContentView({
				from: relations.contentItem.id,
				to: relations.recentContentView.contentItemId,
			}),
		},
		videoMaterial: {
			contentItem: relations.one.contentItem({
				from: relations.videoMaterial.contentItemId,
				to: relations.contentItem.id,
			}),
		},
		noteMaterial: {
			contentItem: relations.one.contentItem({
				from: relations.noteMaterial.contentItemId,
				to: relations.contentItem.id,
			}),
		},
		contentPracticeQuestions: {
			contentItem: relations.one.contentItem({
				from: relations.contentPracticeQuestions.contentItemId,
				to: relations.contentItem.id,
			}),
			question: relations.one.question({
				from: relations.contentPracticeQuestions.questionId,
				to: relations.question.id,
			}),
		},
		userProgress: {
			user: relations.one.user({
				from: relations.userProgress.userId,
				to: relations.user.id,
			}),
			contentItem: relations.one.contentItem({
				from: relations.userProgress.contentItemId,
				to: relations.contentItem.id,
			}),
		},
		recentContentView: {
			user: relations.one.user({
				from: relations.recentContentView.userId,
				to: relations.user.id,
			}),
			contentItem: relations.one.contentItem({
				from: relations.recentContentView.contentItemId,
				to: relations.contentItem.id,
			}),
		},
		userSubjectView: {
			user: relations.one.user({
				from: relations.userSubjectView.userId,
				to: relations.user.id,
			}),
			subject: relations.one.subject({
				from: relations.userSubjectView.subjectId,
				to: relations.subject.id,
			}),
		},
	}),
);
