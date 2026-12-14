import { describe, expect, test } from "bun:test";
import { createDashboardService, type DashboardServiceDependencies } from "./service";

function makeDependencies(overrides: Partial<DashboardServiceDependencies> = {}): DashboardServiceDependencies {
	return {
		userRepository: { countDashboardUsers: async () => undefined },
		questionRepository: { countQuestions: async () => ({ total: 0, essay: 0 }) },
		transactionRepository: { sumSuccessfulTransactionGrossSince: async () => undefined },
		tryoutAdminRepository: { getRecentTryoutsWithCounts: async () => [] },
		...overrides,
	};
}

describe("dashboard service", () => {
	test("asks the read model for month boundaries and defaults missing measures to zero", async () => {
		const userCountsSince: Date[] = [];
		const revenueSince: Date[] = [];
		const now = new Date();
		const service = createDashboardService(
			makeDependencies({
				userRepository: {
					countDashboardUsers: async (since) => {
						userCountsSince.push(since);
						return undefined;
					},
				},
				transactionRepository: {
					sumSuccessfulTransactionGrossSince: async (since) => {
						revenueSince.push(since);
						return undefined;
					},
				},
			}),
		);

		const stats = await service.getDashboardStats();

		const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
		const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
		expect(userCountsSince).toEqual([currentMonthStart]);
		expect(revenueSince).toEqual([currentMonthStart, lastMonthStart]);
		expect(stats).toEqual({
			totalUsers: 0,
			premiumUsers: 0,
			monthlyRevenue: 0,
			usersTrend: null,
			revenueTrend: null,
			totalQuestions: 0,
			essayQuestions: 0,
			recentTryouts: [],
		});
	});

	test("turns the read model counts into the admin stats payload", async () => {
		const revenueCalls: Date[] = [];
		const service = createDashboardService(
			makeDependencies({
				userRepository: { countDashboardUsers: async () => ({ total: 150, premium: 50, createdSince: 100 }) },
				questionRepository: { countQuestions: async () => ({ total: 12, essay: 4 }) },
				transactionRepository: {
					sumSuccessfulTransactionGrossSince: async () => {
						revenueCalls.push(new Date());
						return { total: revenueCalls.length === 1 ? 150000 : 100000 };
					},
				},
			}),
		);

		const stats = await service.getDashboardStats();

		expect(stats).toEqual({
			totalUsers: 150,
			premiumUsers: 50,
			monthlyRevenue: 150000,
			usersTrend: 200,
			revenueTrend: 50,
			totalQuestions: 12,
			essayQuestions: 4,
			recentTryouts: [],
		});
	});
});
