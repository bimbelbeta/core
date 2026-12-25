import type { DbClient } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { referralCode, referralUsage } from "@bimbelbeta/db/schema/referral";
import { and, asc, desc, eq, gt, ilike, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { createUserRepository } from "@/features/user/repository";
import { escapeLikePattern } from "@/lib/utils";

export type ReferralCodeFilter = {
	status: boolean;
	notExpired?: boolean;
	hasQuota?: boolean;
	expired?: boolean;
	quotaReached?: boolean;
};

function codeWhere(query: { search?: string; filter?: ReferralCodeFilter }, now: Date) {
	const filter = query.filter;
	return and(
		query.search ? ilike(referralCode.code, `%${escapeLikePattern(query.search)}%`) : undefined,
		filter ? eq(referralCode.status, filter.status) : undefined,
		filter?.notExpired ? or(isNull(referralCode.validUntil), gt(referralCode.validUntil, now)) : undefined,
		filter?.hasQuota
			? or(isNull(referralCode.maxUsages), gt(referralCode.maxUsages, referralCode.usageCount))
			: undefined,
		filter?.expired ? and(isNotNull(referralCode.validUntil), lte(referralCode.validUntil, now)) : undefined,
		filter?.quotaReached
			? and(isNotNull(referralCode.maxUsages), lte(referralCode.maxUsages, referralCode.usageCount))
			: undefined,
	);
}

export function createReferralRepository(client: DbClient) {
	async function transaction<T>(fn: (referralRepository: ReferralRepository) => Promise<T>): Promise<T> {
		return await client.transaction((tx) => fn(createReferralRepository(tx)));
	}

	return {
		async lockReferralCodeByCode(code: string) {
			const [row] = await client.select().from(referralCode).where(eq(referralCode.code, code)).for("update").limit(1);
			return row;
		},
		async getReferralCodeByCode(code: string) {
			const [row] = await client.select().from(referralCode).where(eq(referralCode.code, code)).limit(1);
			return row;
		},
		async getReferralCodeById(codeId: string) {
			const [row] = await client.select().from(referralCode).where(eq(referralCode.id, codeId)).limit(1);
			return row;
		},
		async getReferralUsagesByReferralCodeId(query: {
			referralCodeId: string;
			limit: number;
			cursorId?: string;
			isBackward: boolean;
		}) {
			return client
				.select({
					usageId: referralUsage.id,
					claimedAt: referralUsage.createdAt,
					userId: user.id,
					userName: user.name,
					userEmail: user.email,
					premiumExpiresAt: user.premiumExpiresAt,
				})
				.from(referralUsage)
				.innerJoin(user, eq(referralUsage.userId, user.id))
				.where(
					and(
						eq(referralUsage.referralCodeId, query.referralCodeId),
						query.cursorId !== undefined
							? query.isBackward
								? lt(referralUsage.id, query.cursorId)
								: gt(referralUsage.id, query.cursorId)
							: undefined,
					),
				)
				.orderBy(query.isBackward ? desc(referralUsage.id) : asc(referralUsage.id))
				.limit(query.limit + 1);
		},
		async countActivePremiumUsersByReferralCodeId(referralCodeId: string) {
			const [row] = await client
				.select({ count: sql<number>`count(*)::int` })
				.from(referralUsage)
				.innerJoin(user, eq(referralUsage.userId, user.id))
				.where(and(eq(referralUsage.referralCodeId, referralCodeId), gt(user.premiumExpiresAt, new Date())));
			return row?.count ?? 0;
		},
		async createReferralCode(values: typeof referralCode.$inferInsert) {
			const [row] = await client.insert(referralCode).values(values).returning();
			return row;
		},
		async getReferralCodes(query: {
			limit: number;
			cursorId?: string;
			isBackward: boolean;
			search?: string;
			filter?: ReferralCodeFilter;
		}) {
			return client
				.select()
				.from(referralCode)
				.where(
					and(
						query.cursorId !== undefined
							? query.isBackward
								? lt(referralCode.id, query.cursorId)
								: gt(referralCode.id, query.cursorId)
							: undefined,
						codeWhere(query, new Date()),
					),
				)
				.orderBy(query.isBackward ? desc(referralCode.id) : asc(referralCode.id))
				.limit(query.limit + 1);
		},
		async countReferralCodes(query: { search?: string; filter?: ReferralCodeFilter }) {
			const [row] = await client
				.select({ count: sql<number>`count(*)::int` })
				.from(referralCode)
				.where(codeWhere(query, new Date()));
			return row?.count ?? 0;
		},
		async getReferralUsageByUserIdAndReferralCodeId(userId: string, referralCodeId: string) {
			const [row] = await client
				.select({ id: referralUsage.id })
				.from(referralUsage)
				.where(and(eq(referralUsage.userId, userId), eq(referralUsage.referralCodeId, referralCodeId)))
				.limit(1);
			return row;
		},
		async createReferralUsage(values: typeof referralUsage.$inferInsert) {
			await client.insert(referralUsage).values(values);
		},
		async incrementReferralCodeUsageCount(referralCodeId: string) {
			await client
				.update(referralCode)
				.set({ usageCount: sql`${referralCode.usageCount} + 1`, updatedAt: new Date() })
				.where(eq(referralCode.id, referralCodeId));
		},
		async getUserPremiumFieldsById(userId: string) {
			const [row] = await client
				.select({ premiumExpiresAt: user.premiumExpiresAt })
				.from(user)
				.where(eq(user.id, userId))
				.for("update")
				.limit(1);
			return row;
		},
		async updateReferralCodeStatus(codeId: string, status: boolean) {
			const [row] = await client
				.update(referralCode)
				.set({ status, updatedAt: new Date() })
				.where(eq(referralCode.id, codeId))
				.returning({ id: referralCode.id });
			return row;
		},
		async deactivateReferralCodes(codeIds: string[]) {
			await client
				.update(referralCode)
				.set({ status: false, updatedAt: new Date() })
				.where(inArray(referralCode.id, codeIds));
		},
		grantUserPremium: createUserRepository(client).grantUserPremium,
		transaction,
	};
}

export type ReferralRepository = ReturnType<typeof createReferralRepository>;
