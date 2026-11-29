import { type } from "arktype";
import { TryoutCategorySchema, TryoutStatusSchema } from "@/common/enums";
import { oc } from "@/lib/contract-definition";

const DashboardStatsSchema = type({
	totalUsers: "number",
	premiumUsers: "number",
	monthlyRevenue: "number",
	usersTrend: "number | null",
	revenueTrend: "number | null",
	totalQuestions: "number",
	essayQuestions: "number",
	recentTryouts: type(
		{
			id: "number",
			title: "string",
			status: TryoutStatusSchema,
			category: TryoutCategorySchema,
			updatedAt: "string | null",
			subtestCount: "number",
			attemptCount: "number",
		},
		"[]",
	),
});

export const adminDashboardContract = {
	stats: oc
		.route({
			path: "/admin/dashboard/stats",
			method: "GET",
			tags: ["Admin - Dashboard"],
		})
		.output(DashboardStatsSchema),
};
