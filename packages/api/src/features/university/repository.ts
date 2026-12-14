import type { DbClient } from "@bimbelbeta/db";
import { university, universityStudyProgram } from "@bimbelbeta/db/schema/university";
import { and, asc, desc, eq, gt, ilike, lt, sql } from "drizzle-orm";
import { escapeLikePattern } from "@/lib/utils";

export type UniversityDetailRow = {
	id: number;
	name: string;
	slug: string;
	logo: string | null;
	description: string | null;
	location: string | null;
	website: string | null;
	rank: number | null;
};

export type UniversityRecord = typeof university.$inferSelect;

export type UniversityRecordRow = {
	id: number;
	name: string;
	slug: string;
	logo: string | null;
	description: string | null;
	location: string | null;
	website: string | null;
	rank: number | null;
	isActive: boolean;
};

export type UniversityListItemRow = UniversityRecordRow & {
	updatedAt: Date | null;
	programCount: number;
	scoreMin: number | null;
	scoreMax: number | null;
};

export type UniversityPageQuery = {
	limit: number;
	cursorId: number | undefined;
	isBackward: boolean;
	search?: string;
	isActive?: boolean;
};

export type UniversityCardRow = {
	id: number;
	name: string;
	slug: string;
	logo: string | null;
	location: string | null;
	rank: number | null;
};

export function createUniversityRepository(client: DbClient) {
	return {
		async getUniversityCards(query: UniversityPageQuery): Promise<UniversityCardRow[]> {
			return client
				.select({
					id: university.id,
					name: university.name,
					slug: university.slug,
					logo: university.logo,
					location: university.location,
					rank: university.rank,
				})
				.from(university)
				.where(
					and(
						query.cursorId !== undefined
							? query.isBackward
								? lt(university.id, query.cursorId)
								: gt(university.id, query.cursorId)
							: undefined,
						query.search && query.search.length > 0
							? ilike(university.name, `%${escapeLikePattern(query.search)}%`)
							: undefined,
					),
				)
				.orderBy(query.isBackward ? desc(university.id) : asc(university.id))
				.limit(query.limit + 1);
		},

		async getUniversitiesForAdmin(
			query: UniversityPageQuery,
		): Promise<{ rows: UniversityListItemRow[]; totalCount: number }> {
			const filters = and(
				query.search ? sql`(${university.name} ILIKE ${`%${escapeLikePattern(query.search)}%`})` : undefined,
				query.isActive !== undefined ? eq(university.isActive, query.isActive) : undefined,
			);

			const [rows, [totals]] = await Promise.all([
				client
					.select({
						id: university.id,
						name: university.name,
						slug: university.slug,
						logo: university.logo,
						description: university.description,
						location: university.location,
						website: university.website,
						rank: university.rank,
						isActive: university.isActive,
						updatedAt: university.updatedAt,
						programCount: sql<number>`count(${universityStudyProgram.id})::int`,
						scoreMin: sql<number | null>`min(${universityStudyProgram.averageScore})::int`,
						scoreMax: sql<number | null>`max(${universityStudyProgram.averageScore})::int`,
					})
					.from(university)
					.leftJoin(universityStudyProgram, eq(universityStudyProgram.universityId, university.id))
					.where(
						and(
							query.cursorId !== undefined
								? query.isBackward
									? lt(university.id, query.cursorId)
									: gt(university.id, query.cursorId)
								: undefined,
							filters,
						),
					)
					.groupBy(university.id)
					.orderBy(query.isBackward ? desc(university.id) : asc(university.id))
					.limit(query.limit + 1),
				client
					.select({ count: sql<number>`count(*)::int` })
					.from(university)
					.where(filters),
			]);

			return { rows, totalCount: totals?.count ?? 0 };
		},

		async getUniversityDetailById(id: number): Promise<UniversityDetailRow | undefined> {
			const [row] = await client
				.select({
					id: university.id,
					name: university.name,
					slug: university.slug,
					logo: university.logo,
					description: university.description,
					location: university.location,
					website: university.website,
					rank: university.rank,
				})
				.from(university)
				.where(eq(university.id, id))
				.limit(1);
			return row;
		},

		async getUniversityById(id: number): Promise<UniversityRecordRow | undefined> {
			const [row] = await client
				.select({
					id: university.id,
					name: university.name,
					slug: university.slug,
					logo: university.logo,
					description: university.description,
					location: university.location,
					website: university.website,
					rank: university.rank,
					isActive: university.isActive,
				})
				.from(university)
				.where(eq(university.id, id))
				.limit(1);
			return row;
		},

		async getUniversityIdBySlug(slug: string): Promise<{ id: number } | undefined> {
			const [row] = await client
				.select({ id: university.id })
				.from(university)
				.where(eq(university.slug, slug))
				.limit(1);
			return row;
		},

		async createUniversity(data: {
			name: string;
			slug: string;
			logo?: string;
			description?: string;
			location?: string;
			website?: string;
			rank?: number;
		}): Promise<UniversityRecord | undefined> {
			const [row] = await client
				.insert(university)
				.values({
					name: data.name,
					slug: data.slug,
					logo: data.logo ?? null,
					description: data.description ?? null,
					location: data.location ?? null,
					website: data.website ?? null,
					rank: data.rank ?? null,
				})
				.returning();
			return row;
		},

		async updateUniversity(
			id: number,
			patch: Partial<
				Pick<
					typeof university.$inferInsert,
					"name" | "slug" | "logo" | "description" | "location" | "website" | "rank" | "isActive"
				>
			>,
		): Promise<UniversityRecord | undefined> {
			const [row] = await client
				.update(university)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(university.id, id))
				.returning();
			return row;
		},

		async deleteUniversity(id: number): Promise<UniversityRecord | undefined> {
			const [row] = await client.delete(university).where(eq(university.id, id)).returning();
			return row;
		},
	};
}

export type UniversityRepository = ReturnType<typeof createUniversityRepository>;
