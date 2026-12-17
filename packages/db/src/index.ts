import { defineRelations } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PoolConfig } from "pg";
import * as auth from "@/schema/auth";
import * as credit from "@/schema/credit";
import * as question from "@/schema/question";
import * as referral from "@/schema/referral";
import * as subject from "@/schema/subject";
import * as transaction from "@/schema/transaction";
import * as tryout from "@/schema/tryout";
import * as university from "@/schema/university";

const schema = {
	// Auth
	user: auth.user,
	session: auth.session,
	account: auth.account,
	verification: auth.verification,
	// Credit
	creditTransaction: credit.creditTransaction,
	// Question
	question: question.question,
	questionChoice: question.questionChoice,
	// Subject
	subject: subject.subject,
	contentItem: subject.contentItem,
	videoMaterial: subject.videoMaterial,
	noteMaterial: subject.noteMaterial,
	contentPracticeQuestions: subject.contentPracticeQuestions,
	userProgress: subject.userProgress,
	recentContentView: subject.recentContentView,
	userSubjectView: subject.userSubjectView,
	// Referral
	referralCode: referral.referralCode,
	referralUsage: referral.referralUsage,
	// Transaction
	transaction: transaction.transaction,
	product: transaction.product,
	// Tryout
	tryout: tryout.tryout,
	tryoutAccessCode: tryout.tryoutAccessCode,
	tryoutSubtest: tryout.tryoutSubtest,
	tryoutSubtestQuestion: tryout.tryoutSubtestQuestion,
	tryoutAttempt: tryout.tryoutAttempt,
	tryoutSubtestAttempt: tryout.tryoutSubtestAttempt,
	tryoutUserAnswer: tryout.tryoutUserAnswer,
	// University
	university: university.university,
	studyProgram: university.studyProgram,
	universityStudyProgram: university.universityStudyProgram,
	programYearlyData: university.programYearlyData,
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
		...auth.authRelations,
		...credit.creditTransactionRelations,
		...question.questionRelations,
		...subject.subjectRelations,
		...tryout.tryoutRelations,
		...university.universityRelations,
	},
});

export type DbClient = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];
