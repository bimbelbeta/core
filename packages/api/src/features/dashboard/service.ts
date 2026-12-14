import { db } from "@bimbelbeta/db";
import { createQuestionRepository, type QuestionRepository } from "@/features/question/repository";
import { createTransactionRepository, type TransactionRepository } from "@/features/transaction/repository";
import { createTryoutAdminRepository, type TryoutAdminRepository } from "@/features/tryout/admin.repository";
import { createUserRepository, type UserRepository } from "@/features/user/repository";

export type DashboardDependencies = {
	users: Pick<UserRepository, "countDashboardUsers">;
	questions: Pick<QuestionRepository, "countQuestions">;
	transactions: Pick<TransactionRepository, "sumSuccessfulTransactionGrossSince">;
	tryouts: Pick<TryoutAdminRepository, "getRecentTryoutsWithCounts">;
};

function monthStart(now: Date, monthOffset: number) {
	return new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
}

export function createDashboardService({ users, questions, transactions, tryouts }: DashboardDependencies) {
	return {
		async stats() {
			const now = new Date();
			const currentMonthStart = monthStart(now, 0);
			const lastMonthStart = monthStart(now, 1);

			const [userCounts, questionCounts, monthlyRevenue, lastMonthRevenue, recentTryouts] = await Promise.all([
				users.countDashboardUsers(currentMonthStart, now),
				questions.countQuestions(),
				transactions.sumSuccessfulTransactionGrossSince(currentMonthStart),
				transactions.sumSuccessfulTransactionGrossSince(lastMonthStart, currentMonthStart),
				tryouts.getRecentTryoutsWithCounts(6),
			]);

			const totalUsers = userCounts?.total ?? 0;
			const currentRevenue = monthlyRevenue?.total ?? 0;
			const previousRevenue = lastMonthRevenue?.total ?? 0;
			const usersBeforeThisMonth = totalUsers - (userCounts?.createdSince ?? 0);

			return {
				totalUsers,
				premiumUsers: userCounts?.premium ?? 0,
				monthlyRevenue: currentRevenue,
				usersTrend:
					usersBeforeThisMonth > 0 ? ((totalUsers - usersBeforeThisMonth) / usersBeforeThisMonth) * 100 : null,
				revenueTrend: previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : null,
				totalQuestions: questionCounts.total,
				essayQuestions: questionCounts.essay,
				recentTryouts: recentTryouts.map((tryout) => ({
					...tryout,
					updatedAt: tryout.updatedAt?.toISOString() ?? null,
				})),
			};
		},
	};
}

export const dashboardService = createDashboardService({
	users: createUserRepository(db),
	questions: createQuestionRepository(db),
	transactions: createTransactionRepository(db),
	tryouts: createTryoutAdminRepository(db),
});
