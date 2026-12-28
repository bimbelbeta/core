import { tryoutAccessCode } from "@bimbelbeta/db/schema/tryout";
import { type } from "arktype";
import { createSelectSchema } from "drizzle-orm/arktype";
import {
	AttemptStatusFilterSchema,
	LiveAttemptStatusSchema,
	TryoutAttemptStatusSchema,
	TryoutCategorySchema,
	TryoutStatusSchema,
} from "@/common/enums";
import { PageInfoSchema, PaginationInputSchema } from "@/common/pagination";
import { ReviewQuestionSchema, TryoutAttemptBaseSchema, TryoutSchema, TryoutSubtestSchema } from "@/common/tryout";
import { oc } from "@/lib/contract-definition";

const TryoutListSchema = TryoutSchema.merge({
	subtestCount: "number",
	attemptCount: "number",
});

const TryoutCreateInputSchema = type({
	title: "string",
	description: "string | null?",
	category: TryoutCategorySchema,
	startsAt: "string?",
	endsAt: "string?",
});

const TryoutUpdateInputSchema = type({
	"...": TryoutCreateInputSchema.partial(),
	id: "number",
	"status?": TryoutStatusSchema,
});

const TryoutAttemptSchema = TryoutAttemptBaseSchema;

const AccessCodeSchema = createSelectSchema(tryoutAccessCode)
	.pick("codePreview", "label", "isActive", "expiresAt", "maxUses", "usedCount", "createdAt", "updatedAt")
	.merge({
		id: "number",
		expiresAt: "Date | null",
		maxUses: "number | null",
		createdAt: "Date | null",
		updatedAt: "Date | null",
	});

export const adminTryoutAttemptContract = {
	list: oc
		.route({ path: "/admin/tryouts/{id}/attempts", method: "GET", tags: ["Admin - Tryouts"] })
		.input(
			type({
				"...": PaginationInputSchema,
				id: "number",
				"search?": "string",
				"status?": AttemptStatusFilterSchema,
			}),
		)
		.output(
			type({
				items: type(
					{
						attempt: TryoutAttemptSchema.merge({ rank: "number | null" }),
						user: {
							id: "string",
							name: "string",
							email: "string",
							image: "string | null",
							createdAt: "Date",
						},
						subtestAttempts: type(
							{
								subtestId: "number",
								score: "number | null",
							},
							"[]",
						),
					},
					"[]",
				),
				pageInfo: PageInfoSchema,
			}),
		),
	live: oc
		.route({ path: "/admin/tryouts/{id}/attempts/live", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ "...": PaginationInputSchema, id: "number", "search?": "string" }))
		.output(
			type({
				summary: { idle: "number", working: "number", break: "number", finished: "number" },
				items: type(
					{
						attemptId: "number",
						attemptNumber: "number",
						user: { name: "string", email: "string" },
						status: LiveAttemptStatusSchema,
						subtest: type({
							name: "string",
							position: "number",
							answeredCount: "number",
							questionCount: "number",
						}).or("null"),
						deadline: "Date | null",
						lastActivityAt: "Date | null",
						finishedAt: "Date | null",
					},
					"[]",
				),
				pageInfo: PageInfoSchema,
			}),
		),
	find: oc
		.route({ path: "/admin/tryouts/{id}/attempts/{attemptId}", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number", attemptId: "number" }))
		.output(
			type({
				attemptNumber: "number",
				user: { name: "string", email: "string" },
				finishedSubtests: type({ id: "number", name: "string", correctCount: "number", questionCount: "number" }, "[]"),
			}),
		),
	review: oc
		.route({
			path: "/admin/tryouts/{id}/attempts/{attemptId}/subtests/{subtestId}/review",
			method: "GET",
			tags: ["Admin - Tryouts"],
		})
		.input(type({ id: "number", attemptId: "number", subtestId: "number" }))
		.output(type({ questions: ReviewQuestionSchema.array() })),
	export: oc
		.route({ path: "/admin/tryouts/{id}/attempts/export", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number", "includeRetakes?": "boolean" }))
		.output(
			type({
				tryout: {
					id: "number",
					title: "string",
					category: TryoutCategorySchema,
				},
				subtests: type(
					{
						id: "number",
						name: "string",
						order: "number",
					},
					"[]",
				),
				rows: type(
					{
						attemptId: "number",
						attemptNumber: "number",
						rank: "number | null",
						userId: "string",
						userName: "string",
						userEmail: "string",
						targetUniversityName: "string | null",
						targetStudyProgramName: "string | null",
						status: TryoutAttemptStatusSchema,
						startedAt: "Date",
						completedAt: "Date | null",
						totalScore: "number | null",
						subtestScores: type(
							{
								subtestId: "number",
								score: "number | null",
								correctCount: "number",
								questionCount: "number",
							},
							"[]",
						),
					},
					"[]",
				),
			}),
		),
};

export const adminTryoutContract = {
	create: oc
		.route({ path: "/admin/tryouts", method: "POST", tags: ["Admin - Tryouts"] })
		.input(TryoutCreateInputSchema)
		.output(type({ message: "string", id: "number" })),
	duplicate: oc
		.route({ path: "/admin/tryouts/{id}/duplicate", method: "POST", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(type({ message: "string", id: "number" })),
	list: oc
		.route({ path: "/admin/tryouts", method: "GET", tags: ["Admin - Tryouts"] })
		.input(
			type({
				"...": PaginationInputSchema,
				search: "string?",
				"category?": TryoutCategorySchema,
				"status?": TryoutStatusSchema,
				sort: "'terbaru' | 'terlama'?",
			}),
		)
		.output(type({ items: TryoutListSchema.array(), pageInfo: PageInfoSchema })),
	find: oc
		.route({ path: "/admin/tryouts/{id}", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(type({ tryout: TryoutSchema, subtests: TryoutSubtestSchema.array() })),
	publishCheck: oc
		.route({ path: "/admin/tryouts/{id}/publish-check", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(
			type({
				questions: type(
					{
						id: "number",
						subtestId: "number",
						subtestName: "string",
						position: "number",
						problems: "('missingDiscussion' | 'duplicateChoices')[]",
						imageUrls: "string[]",
					},
					"[]",
				),
			}),
		),
	update: oc
		.route({ path: "/admin/tryouts/{id}", method: "PATCH", tags: ["Admin - Tryouts"] })
		.input(TryoutUpdateInputSchema)
		.output(type({ message: "string" })),
	remove: oc
		.route({ path: "/admin/tryouts/{id}", method: "DELETE", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(type({ message: "string" })),
	attempts: adminTryoutAttemptContract,
	listAccessCodes: oc
		.route({ path: "/admin/tryouts/{id}/access-codes", method: "GET", tags: ["Admin - Tryouts"] })
		.input(type({ id: "number" }))
		.output(AccessCodeSchema.array()),
	createAccessCode: oc
		.route({ path: "/admin/tryouts/{id}/access-codes", method: "POST", tags: ["Admin - Tryouts"] })
		.input(
			type({
				id: "number",
				label: "string?",
				code: "string?",
				expiresAt: "string?",
				maxUses: "number?",
			}),
		)
		.output(type({ "...": AccessCodeSchema, code: "string" })),
	updateAccessCodeStatus: oc
		.route({ path: "/admin/tryouts/{id}/access-codes/{accessCodeId}", method: "PATCH", tags: ["Admin - Tryouts"] })
		.input(
			type({
				id: "number",
				accessCodeId: "number",
				isActive: "boolean",
			}),
		)
		.output(type({ id: "number", isActive: "boolean" })),
};
