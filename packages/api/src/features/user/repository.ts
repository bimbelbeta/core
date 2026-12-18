import type { Role } from "@bimbelbeta/contract/common/roles";
import type { DbClient } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { creditTransaction } from "@bimbelbeta/db/schema/credit";

import { and, asc, count, desc, eq, gt, ilike, isNull, lt, lte, or, sql } from "drizzle-orm";
import { escapeLikePattern } from "@/lib/utils";

export type UserRow = typeof user.$inferSelect;

export type UserUpdateValues = Partial<UserRow>;

export type DashboardUserCounts = {
	total: number;
	premium: number;
	createdSince: number;
};

export type ListUsersParams = {
	limit: number;
	cursorCreatedAt?: { date: Date; id: string };
	isBackward: boolean;
	search?: string;
	role?: Role;
	isPremium?: boolean;
	newestFirst: boolean;
	now: Date;
};

function userCursorFilter(cursor: { date: Date; id: string }, descending: boolean) {
	return or(
		descending ? lt(user.createdAt, cursor.date) : gt(user.createdAt, cursor.date),
		and(eq(user.createdAt, cursor.date), descending ? lt(user.id, cursor.id) : gt(user.id, cursor.id)),
	);
}

export function createUserRepository(client: DbClient) {
	return {
		async updateUserTarget(userId: string, universityId: number, studyProgramId: number) {
			const [updated] = await client
				.update(user)
				.set({
					targetUniversityId: universityId,
					targetStudyProgramId: studyProgramId,
				})
				.where(eq(user.id, userId))
				.returning({
					id: user.id,
					targetUniversityId: user.targetUniversityId,
					targetStudyProgramId: user.targetStudyProgramId,
				});

			return updated;
		},

		async getUsers(params: ListUsersParams) {
			const { limit, cursorCreatedAt, isBackward, search, role, isPremium, newestFirst, now } = params;
			const descending = newestFirst !== isBackward;

			const rows = await client
				.select()
				.from(user)
				.where(
					and(
						cursorCreatedAt ? userCursorFilter(cursorCreatedAt, descending) : undefined,
						search
							? or(
									ilike(user.name, `%${escapeLikePattern(search)}%`),
									ilike(user.email, `%${escapeLikePattern(search)}%`),
								)
							: undefined,
						role ? eq(user.role, role) : undefined,
						isPremium === undefined
							? undefined
							: isPremium
								? gt(user.premiumExpiresAt, now)
								: or(isNull(user.premiumExpiresAt), lte(user.premiumExpiresAt, now)),
					),
				)
				.orderBy(descending ? desc(user.createdAt) : asc(user.createdAt), descending ? desc(user.id) : asc(user.id))
				.limit(limit + 1);

			return rows;
		},

		async getUserById(userId: string) {
			const [userData] = await client.select().from(user).where(eq(user.id, userId)).limit(1);

			return userData;
		},

		async getCreditHistoryByUserId(userId: string, limit: number) {
			const rows = await client
				.select()
				.from(creditTransaction)
				.where(eq(creditTransaction.userId, userId))
				.orderBy(desc(creditTransaction.createdAt))
				.limit(limit);

			return rows;
		},

		async updateUser(userId: string, values: UserUpdateValues) {
			const [updated] = await client.update(user).set(values).where(eq(user.id, userId)).returning();

			return updated;
		},

		grantUserPremium: async (userId: string, expiresAt: Date) => {
			await client
				.update(user)
				.set({
					premiumExpiresAt: sql`GREATEST(COALESCE(${user.premiumExpiresAt}, ${expiresAt}), ${expiresAt})`,
				})
				.where(eq(user.id, userId));
		},

		async countDashboardUsers(since: Date, now: Date): Promise<DashboardUserCounts | undefined> {
			const [row] = await client
				.select({
					total: count(),
					premium: sql<number>`count(*) filter (where ${user.premiumExpiresAt} > ${now})`.mapWith(Number),
					createdSince: sql<number>`count(*) filter (where ${user.createdAt} >= ${since})`.mapWith(Number),
				})
				.from(user);
			return row;
		},
	};
}

export type UserRepository = ReturnType<typeof createUserRepository>;
