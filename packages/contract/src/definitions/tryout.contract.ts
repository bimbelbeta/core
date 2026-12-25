import { question } from "@bimbelbeta/db/schema/question";
import { tryout, tryoutSubtestAttempt, tryoutUserAnswer } from "@bimbelbeta/db/schema/tryout";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import { ChoiceSchema, ChoiceWithAnswerSchema } from "@/common/choices";
import { TryoutCategorySchema } from "@/common/enums";
import { PageInfoSchema, PaginationInputSchema } from "@/common/pagination";
import { TryoutAttemptBaseSchema, TryoutSubtestSchema } from "@/common/tryout";
import { oc } from "@/lib/contract-definition";

const TryoutLevelSchema = type("'utbk' | 'tka'");
const TryoutAttemptStatus = "'not_started' | 'ongoing' | 'finished'";

// ChoiceSchema and ChoiceWithAnswerSchema imported from common/choices

const UserAnswerSchema = createSelectSchema(tryoutUserAnswer)
	.pick("selectedChoiceId", "selectedChoiceIds", "essayAnswer", "isDoubtful")
	.merge({ selectedChoiceIds: "number[] | null" });

const TryoutSchema = createSelectSchema(tryout)
	.pick("title", "description", "passingGrade", "category", "status", "startsAt", "endsAt", "createdAt", "updatedAt")
	.merge({
		id: "number",
		startsAt: "Date | null",
		endsAt: "Date | null",
		createdAt: "Date | null",
		updatedAt: "Date | null",
	});

const TryoutListItemSchema = createSelectSchema(tryout)
	.pick("title", "passingGrade", "category", "startsAt", "endsAt")
	.merge({ id: "number", startsAt: "Date | null", endsAt: "Date | null" });

const QuestionBaseSchema = createSelectSchema(question)
	.pick("type")
	.merge({ id: "number", content: "Record<string, unknown>" });

const ReviewQuestionBaseSchema = createSelectSchema(question)
	.pick("type", "discussion", "essayCorrectAnswer")
	.merge({ id: "number", content: "Record<string, unknown>" });

const TryoutQuestionSchema = type({
	"...": QuestionBaseSchema,
	choices: ChoiceSchema.array(),
	userAnswer: UserAnswerSchema,
});

const ReviewQuestionSchema = type({
	"...": ReviewQuestionBaseSchema,
	discussion: "Record<string, unknown> | null",
	choices: ChoiceWithAnswerSchema.array(),
	userAnswer: UserAnswerSchema,
});

const TryoutAttemptSchema = TryoutAttemptBaseSchema.merge({
	usedAccessCode: "boolean",
});

const TryoutSubtestAttemptSchema = createSelectSchema(tryoutSubtestAttempt)
	.pick("tryoutAttemptId", "subtestId", "startedAt", "completedAt", "deadline", "status", "score")
	.merge({ id: "number", startedAt: "Date", completedAt: "Date | null", deadline: "Date", score: "number | null" });

const TryoutHistoryItemSchema = type({
	id: "number",
	attemptNumber: "number",
	score: "number | null",
	maxScore: "number",
	status: TryoutAttemptStatus,
	startedAt: "Date",
	completedAt: "Date | null",
	tryout: {
		id: "number",
		title: "string",
		category: TryoutCategorySchema,
	},
});

export type TryoutQuestion = typeof TryoutQuestionSchema.infer;
export type ReviewQuestion = typeof ReviewQuestionSchema.infer;

export const tryoutContract = {
	list: oc
		.route({ path: "/tryouts", method: "GET", tags: ["Tryouts"] })
		.input(
			type({
				"limit?": "number >= 1",
				"after?": "string",
				"before?": "string",
				"level?": TryoutLevelSchema,
				"category?": TryoutCategorySchema,
			}),
		)
		.output(
			type({
				items: type(
					{
						"...": TryoutListItemSchema,
						attemptId: "number | null",
						attemptNumber: "number | null",
						attemptStatus: `${TryoutAttemptStatus} | null`,
						isOpen: "boolean",
					},
					"[]",
				),
				pageInfo: PageInfoSchema,
			}),
		),
	active: oc.route({ path: "/tryouts/active", method: "GET", tags: ["Tryouts"] }).output(
		type(
			{
				id: "number",
				attemptId: "number",
				attemptNumber: "number",
				title: "string",
				category: TryoutCategorySchema,
				totalSubtests: "number",
				completedSubtests: "number",
				activeSubtestName: "string | null",
				activeDeadline: "Date | null",
				breakDeadline: "Date | null",
			},
			"[]",
		),
	),
	featured: oc.route({ path: "/tryouts/featured", method: "GET", tags: ["Tryouts"] }).output(
		type({
			"...": TryoutListItemSchema,
			startedAt: "Date | null",
			completedAt: "Date | null",
			attemptId: "number | null",
			attemptStatus: `${TryoutAttemptStatus} | null`,
			status: "'finished' | 'not_started' | 'ongoing'",
		}),
	),
	preview: oc
		.route({ path: "/tryouts/{id}/preview", method: "GET", tags: ["Tryouts"] })
		.input(type({ id: "number" }))
		.output(
			type({
				id: "number",
				title: "string",
				description: "string | null",
				category: TryoutCategorySchema,
				passingGrade: "number",
				startsAt: "Date | null",
				endsAt: "Date | null",
				isOpen: "boolean",
				attemptId: "number | null",
				attemptNumber: "number | null",
				attemptStatus: `${TryoutAttemptStatus} | null`,
				subtests: type(
					{
						id: "number",
						name: "string",
						description: "string | null",
						duration: "number",
						order: "number",
						questionCount: "number",
					},
					"[]",
				),
			}),
		),
	find: oc
		.route({ path: "/tryouts/{id}", method: "GET", tags: ["Tryouts"] })
		.input(type({ id: "number" }))
		.output(
			type({
				"...": TryoutSchema,
				subtests: TryoutSubtestSchema.array(),
				attempt: TryoutAttemptSchema,
				currentSubtest: type({
					"...": TryoutSubtestSchema,
					questions: TryoutQuestionSchema.array(),
					deadline: "Date | null",
					status: TryoutAttemptStatus,
				}).or("null"),
				overallDeadline: "Date",
				breakDeadline: "Date | null",
				autoSubmittedSubtestId: "number | null",
				totalSubtests: "number",
				completedSubtests: "number",
			}),
		),
	start: oc
		.route({ path: "/tryouts/{id}/start", method: "POST", tags: ["Tryouts"] })
		.input(
			type({ id: "number", imageUrl: "string?", useCredit: "boolean?", accessCode: "string?", retake: "boolean?" }),
		)
		.output(
			type({
				id: "number",
				userId: "string",
				tryoutId: "number",
				attemptNumber: "number",
				startedAt: "Date",
				deadline: "Date",
				completedAt: "Date | null",
				breakEndsAt: "Date | null",
				status: TryoutAttemptStatus,
				score: "number | null",
				submittedImageUrl: "string | null",
				isRevoked: "boolean",
				usedCredit: "boolean",
				usedAccessCode: "boolean",
				"overallDeadline?": "Date",
			}),
		),
	startSubtest: oc
		.route({ path: "/tryouts/{tryoutId}/subtests/{subtestId}/start", method: "POST", tags: ["Tryouts"] })
		.input(type({ tryoutId: "number", subtestId: "number" }))
		.output(TryoutSubtestAttemptSchema),
	saveAnswer: oc
		.route({ path: "/tryouts/{tryoutId}/questions/{questionId}/answer", method: "POST", tags: ["Tryouts"] })
		.input(
			type({
				tryoutId: "number",
				"attemptId?": "number",
				questionId: "number",
				answerType: "'choice'",
				selectedChoiceId: "number",
			})
				.or(
					type({
						tryoutId: "number",
						"attemptId?": "number",
						questionId: "number",
						answerType: "'complex'",
						selectedChoiceIds: "number[]",
					}),
				)
				.or(
					type({
						tryoutId: "number",
						"attemptId?": "number",
						questionId: "number",
						answerType: "'essay'",
						essayAnswer: "string",
					}),
				),
		)
		.output(type({ success: "boolean" })),
	/**
	 * Toggles the "ragu-ragu" (uncertain/flagged for review) status of a question.
	 * In Indonesian educational context, "ragu-ragu" means a student is unsure about
	 * their answer and wants to flag it for review before final submission.
	 */
	toggleRaguRagu: oc
		.route({
			path: "/tryouts/{tryoutId}/questions/{questionId}/ragu-ragu",
			method: "POST",
			tags: ["Tryouts"],
		})
		.input(type({ tryoutId: "number", questionId: "number" }))
		.output(type({ success: "boolean" })),
	submitSubtest: oc
		.route({ path: "/tryouts/{tryoutId}/subtests/{subtestId}/submit", method: "POST", tags: ["Tryouts"] })
		.input(type({ tryoutId: "number", subtestId: "number" }))
		.output(
			type({
				success: "true",
				tryoutCompleted: "false",
				nextSubtestId: "number",
				breakDeadline: "Date | null",
				autoCompletedByTimer: "boolean",
			}).or(type({ success: "true", tryoutCompleted: "true", score: "number", autoCompletedByTimer: "boolean" })),
		),
	submitTryout: oc
		.route({ path: "/tryouts/{tryoutId}/submit", method: "POST", tags: ["Tryouts"] })
		.input(type({ tryoutId: "number" }))
		.output(type({ success: "true", score: "number" })),
	history: oc
		.route({ path: "/tryouts/history", method: "GET", tags: ["Tryouts"] })
		.output(TryoutHistoryItemSchema.array()),
	weakestSubtests: oc
		.route({ path: "/tryouts/weakest-subtests", method: "GET", tags: ["Tryouts"] })
		.input(type({ level: TryoutLevelSchema }))
		.output(
			type({
				tryoutCount: "number",
				subtests: type(
					{
						name: "string",
						category: TryoutCategorySchema,
						correctCount: "number",
						questionCount: "number",
						subjectId: "number | null",
						video: type({ contentId: "number", title: "string" }).or("null"),
					},
					"[]",
				),
			}),
		),
	wrongQuestions: oc
		.route({ path: "/tryouts/wrong-questions", method: "GET", tags: ["Tryouts"] })
		.input(type({ "...": PaginationInputSchema, level: TryoutLevelSchema, "subtest?": "string" }))
		.output(
			type({
				items: type(
					{
						"...": ReviewQuestionSchema,
						attemptId: "number",
						tryoutTitle: "string",
						subtestName: "string",
					},
					"[]",
				),
				subtests: type({ name: "string", wrongCount: "number" }, "[]"),
				pageInfo: PageInfoSchema,
			}),
		),
	result: oc
		.route({ path: "/tryouts/attempts/{attemptId}", method: "GET", tags: ["Tryouts"] })
		.input(type({ attemptId: "number" }))
		.output(
			type({
				id: "number",
				attemptNumber: "number",
				isRetake: "boolean",
				startedAt: "Date",
				score: "number | null",
				maxScore: "number",
				deadline: "Date",
				completedAt: "Date | null",
				status: TryoutAttemptStatus,
				usedCredit: "boolean",
				usedAccessCode: "boolean",
				tryout: {
					id: "number",
					title: "string",
					category: TryoutCategorySchema,
					passingGrade: "number",
					isOpen: "boolean",
					subtests: type(
						{
							id: "number",
							name: "string",
							duration: "number",
						},
						"[]",
					),
				},
				subtestAttempts: type(
					{
						id: "number",
						subtestId: "number",
						status: TryoutAttemptStatus,
						completedAt: "Date | null",
						score: "number | null",
						correctCount: "number",
						questionCount: "number",
					},
					"[]",
				),
				allAttempts: type(
					{
						id: "number",
						attemptNumber: "number",
						score: "number | null",
						status: TryoutAttemptStatus,
						completedAt: "Date | null",
					},
					"[]",
				),
			}),
		),
	ranking: oc
		.route({ path: "/tryouts/{id}/ranking", method: "GET", tags: ["Tryouts"] })
		.input(
			type({
				"...": PaginationInputSchema,
				id: "number",
				"search?": "string",
				"universityId?": "number",
			}),
		)
		.output(
			type({
				items: type(
					{
						rank: "number",
						userId: "string",
						name: "string",
						targetUniversityName: "string | null",
						targetStudyProgramName: "string | null",
						score: "number",
					},
					"[]",
				),
				myRank: type({
					rank: "number",
					score: "number",
					totalParticipants: "number",
					percentile: "number",
				}).or("null"),
				pageInfo: PageInfoSchema,
			}),
		),
	review: oc
		.route({
			path: "/tryouts/attempts/{attemptId}/subtests/{subtestId}/review",
			method: "GET",
			tags: ["Tryouts"],
		})
		.input(type({ attemptId: "number", subtestId: "number" }))
		.output(
			type({
				tryout: {
					id: "number",
					title: "string",
					category: TryoutCategorySchema,
					isOpen: "boolean",
				},
				attemptNumber: "number",
				isRetake: "boolean",
				subtest: { name: "string" },
				questions: ReviewQuestionSchema.array(),
			}),
		),
};
