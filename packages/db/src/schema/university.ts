import { defineRelationsPart } from "drizzle-orm";
import { boolean, integer, text, timestamp, unique } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { STUDY_PROGRAM_CATEGORIES } from "@/schema/enum-values";

export const studyProgramCategory = app.enum("study_program_category", STUDY_PROGRAM_CATEGORIES);

export const university = app.table(
	"university",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		name: text().notNull(),
		slug: text().notNull(),
		logo: text(),
		description: text(),
		location: text(),
		website: text(),
		rank: integer(),
		isActive: boolean("is_active").notNull().default(true),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [unique("university_slug").on(table.slug)],
);

export const studyProgram = app.table(
	"study_program",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		name: text().notNull(),
		slug: text().notNull(),
		description: text(),
		category: studyProgramCategory("category"),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [unique("study_program_slug").on(table.slug)],
);

export const universityStudyProgram = app.table(
	"university_study_program",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		universityId: integer("university_id")
			.notNull()
			.references(() => university.id, { onDelete: "cascade" }),
		studyProgramId: integer("study_program_id")
			.notNull()
			.references(() => studyProgram.id, { onDelete: "cascade" }),
		tuition: integer(),
		capacity: integer(),
		accreditation: text(),
		averageScore: integer("average_score").notNull().default(500),
		isActive: boolean("is_active").notNull().default(true),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [unique("university_study_program_unique").on(table.universityId, table.studyProgramId)],
);

export const programYearlyData = app.table(
	"program_yearly_data",
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		universityStudyProgramId: integer("university_study_program_id")
			.notNull()
			.references(() => universityStudyProgram.id, { onDelete: "cascade" }),
		year: integer().notNull(),
		averageGrade: integer("average_grade"),
		passingGrade: integer("passing_grade"),
		applicantCount: integer("applicant_count"),
		passedCount: integer("passed_count"),
		createdAt: timestamp("created_at").defaultNow(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [unique("program_yearly_data_unique").on(table.universityStudyProgramId, table.year)],
);

export const universityRelations = defineRelationsPart(
	{
		university,
		studyProgram,
		universityStudyProgram,
		programYearlyData,
	},
	(relations) => ({
		university: {
			studyPrograms: relations.many.universityStudyProgram({
				from: relations.university.id,
				to: relations.universityStudyProgram.universityId,
			}),
		},
		studyProgram: {
			universities: relations.many.universityStudyProgram({
				from: relations.studyProgram.id,
				to: relations.universityStudyProgram.studyProgramId,
			}),
		},
		universityStudyProgram: {
			university: relations.one.university({
				from: relations.universityStudyProgram.universityId,
				to: relations.university.id,
			}),
			studyProgram: relations.one.studyProgram({
				from: relations.universityStudyProgram.studyProgramId,
				to: relations.studyProgram.id,
			}),
			yearlyData: relations.many.programYearlyData({
				from: relations.universityStudyProgram.id,
				to: relations.programYearlyData.universityStudyProgramId,
			}),
		},
		programYearlyData: {
			universityStudyProgram: relations.one.universityStudyProgram({
				from: relations.programYearlyData.universityStudyProgramId,
				to: relations.universityStudyProgram.id,
			}),
		},
	}),
);
