import { defineRelations } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PoolConfig } from "pg";
import { account, authRelations, session, user, verification } from "@/schema/auth";
import { creditTransaction, creditTransactionRelations } from "@/schema/credit";
import { question, questionChoice, questionRelations } from "@/schema/question";
import { referralCode, referralUsage } from "@/schema/referral";
import {
	contentItem,
	contentPracticeQuestions,
	noteMaterial,
	recentContentView,
	subject,
	subjectRelations,
	userProgress,
	userSubjectView,
	videoMaterial,
} from "@/schema/subject";
import { product, transaction } from "@/schema/transaction";
import {
	tryout,
	tryoutAccessCode,
	tryoutAttempt,
	tryoutRelations,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@/schema/tryout";
import {
	programYearlyData,
	studyProgram,
	university,
	universityRelations,
	universityStudyProgram,
} from "@/schema/university";

const schema = {
	// Auth
	user,
	session,
	account,
	verification,
	// Credit
	creditTransaction,
	// Question
	question,
	questionChoice,
	// Subject
	subject,
	contentItem,
	videoMaterial,
	noteMaterial,
	contentPracticeQuestions,
	userProgress,
	recentContentView,
	userSubjectView,
	// Referral
	referralCode,
	referralUsage,
	// Transaction
	transaction,
	product,
	// Tryout
	tryout,
	tryoutAccessCode,
	tryoutSubtest,
	tryoutSubtestQuestion,
	tryoutAttempt,
	tryoutSubtestAttempt,
	tryoutUserAnswer,
	// University
	university,
	studyProgram,
	universityStudyProgram,
	programYearlyData,
};

// Define main relations (empty base - all relations defined in parts)
const relations = defineRelations(schema, () => ({}));

const connection: PoolConfig = {
	connectionString: process.env.DATABASE_URL || "",
	options: "-c search_path=app,public",
	...(process.env.NODE_ENV !== "production" ? { ssl: false } : null),
};

export const db = drizzle({
	connection,
	relations: {
		...relations,
		...authRelations,
		...creditTransactionRelations,
		...questionRelations,
		...subjectRelations,
		...tryoutRelations,
		...universityRelations,
	},
});

db.$client.on("error", (error) => {
	const detail =
		error instanceof Error
			? {
					name: error.name,
					message: error.message,
					...("code" in error && typeof error.code === "string" ? { code: error.code } : null),
				}
			: String(error);
	console.error(JSON.stringify({ level: "error", message: "db_pool", error: detail }));
});

export type DbClient = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];
