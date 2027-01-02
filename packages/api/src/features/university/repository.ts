import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import type { DbClient } from "@bimbelbeta/db";
import { programYearlyData, studyProgram, university, universityStudyProgram } from "@bimbelbeta/db/schema/university";
import { and, asc, desc, eq, gt, ilike, lt, or, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { escapeLikePattern } from "@/lib/utils";

type PageQuery = {
	limit: number;
	cursorId: number | undefined;
	isBackward: boolean;
};

type UniversityPageQuery = PageQuery & { search?: string; isActive?: boolean };
type StudyProgramPageQuery = UniversityPageQuery & { category?: StudyProgramCategory };
type UniversityProgramPageQuery = PageQuery & { universityId?: number; studyProgramId?: number };

export type UniversityProgramData = {
	universityId: number;
	studyProgramId: number;
	tuition?: number;
	capacity?: number;
	accreditation?: string;
	averageScore: number;
};

const universityDetailColumns = {
	id: university.id,
	name: university.name,
	slug: university.slug,
	logo: university.logo,
	description: university.description,
	location: university.location,
	website: university.website,
	rank: university.rank,
};

const universityRecordColumns = {
	...universityDetailColumns,
	isActive: university.isActive,
};

const studyProgramColumns = {
	id: studyProgram.id,
	name: studyProgram.name,
	slug: studyProgram.slug,
	description: studyProgram.description,
	category: studyProgram.category,
};

const universityProgramSelect = {
	id: universityStudyProgram.id,
	universityId: university.id,
	universityName: university.name,
	universitySlug: university.slug,
	studyProgramId: studyProgram.id,
	studyProgramName: studyProgram.name,
	studyProgramCategory: studyProgram.category,
	tuition: universityStudyProgram.tuition,
	capacity: universityStudyProgram.capacity,
	accreditation: universityStudyProgram.accreditation,
	averageScore: universityStudyProgram.averageScore,
	isActive: universityStudyProgram.isActive,
};

function idCursorWhere(column: PgColumn, query: PageQuery) {
	if (query.cursorId === undefined) return undefined;
	return query.isBackward ? lt(column, query.cursorId) : gt(column, query.cursorId);
}

function idOrder(column: PgColumn, isBackward: boolean) {
	return isBackward ? desc(column) : asc(column);
}

export function createUniversityRepository(client: DbClient) {
	return {
		async getUniversityCards(query: UniversityPageQuery) {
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
						eq(university.isActive, true),
						idCursorWhere(university.id, query),
						query.search ? ilike(university.name, `%${escapeLikePattern(query.search)}%`) : undefined,
					),
				)
				.orderBy(idOrder(university.id, query.isBackward))
				.limit(query.limit + 1);
		},

		async getUniversitiesForAdmin(query: UniversityPageQuery) {
			const filters = and(
				query.search ? sql`(${university.name} ILIKE ${`%${escapeLikePattern(query.search)}%`})` : undefined,
				query.isActive !== undefined ? eq(university.isActive, query.isActive) : undefined,
			);

			const [rows, [totals]] = await Promise.all([
				client
					.select({
						...universityRecordColumns,
						updatedAt: university.updatedAt,
						programCount: sql<number>`count(${universityStudyProgram.id})::int`,
						scoreMin: sql<number | null>`min(${universityStudyProgram.averageScore})::int`,
						scoreMax: sql<number | null>`max(${universityStudyProgram.averageScore})::int`,
					})
					.from(university)
					.leftJoin(universityStudyProgram, eq(universityStudyProgram.universityId, university.id))
					.where(and(idCursorWhere(university.id, query), filters))
					.groupBy(university.id)
					.orderBy(idOrder(university.id, query.isBackward))
					.limit(query.limit + 1),
				client
					.select({ count: sql<number>`count(*)::int` })
					.from(university)
					.where(filters),
			]);

			return { rows, totalCount: totals?.count ?? 0 };
		},

		async getUniversityDetailById(id: number) {
			const [row] = await client
				.select(universityDetailColumns)
				.from(university)
				.where(and(eq(university.id, id), eq(university.isActive, true)))
				.limit(1);
			return row;
		},

		async getUniversityById(id: number) {
			const [row] = await client.select(universityRecordColumns).from(university).where(eq(university.id, id)).limit(1);
			return row;
		},

		async getUniversityIdBySlug(slug: string) {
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
		}) {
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
		) {
			const [row] = await client
				.update(university)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(university.id, id))
				.returning();
			return row;
		},

		async deleteUniversity(id: number) {
			const [row] = await client.delete(university).where(eq(university.id, id)).returning();
			return row;
		},

		async getStudyPrograms(query: StudyProgramPageQuery) {
			return client
				.select(studyProgramColumns)
				.from(studyProgram)
				.where(
					and(
						idCursorWhere(studyProgram.id, query),
						query.search ? sql`${studyProgram.name} ILIKE ${`%${escapeLikePattern(query.search)}%`}` : undefined,
						query.category ? eq(studyProgram.category, query.category) : undefined,
					),
				)
				.orderBy(idOrder(studyProgram.id, query.isBackward))
				.limit(query.limit + 1);
		},

		async getStudyProgramById(id: number) {
			const [row] = await client.select(studyProgramColumns).from(studyProgram).where(eq(studyProgram.id, id)).limit(1);
			return row;
		},

		async getStudyProgramIdBySlug(slug: string) {
			const [row] = await client
				.select({ id: studyProgram.id })
				.from(studyProgram)
				.where(eq(studyProgram.slug, slug))
				.limit(1);
			return row;
		},

		async createStudyProgram(data: {
			name: string;
			slug: string;
			description?: string;
			category: StudyProgramCategory;
		}) {
			const [row] = await client
				.insert(studyProgram)
				.values({
					name: data.name,
					slug: data.slug,
					description: data.description ?? null,
					category: data.category,
				})
				.returning();
			return row;
		},

		async updateStudyProgram(
			id: number,
			patch: Partial<Pick<typeof studyProgram.$inferInsert, "name" | "slug" | "description" | "category">>,
		) {
			const [row] = await client
				.update(studyProgram)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(studyProgram.id, id))
				.returning();
			return row;
		},

		async deleteStudyProgram(id: number) {
			const [row] = await client.delete(studyProgram).where(eq(studyProgram.id, id)).returning();
			return row;
		},

		async getUniversityProgramCards(query: UniversityPageQuery) {
			return client
				.select({
					id: universityStudyProgram.id,
					universityId: university.id,
					studyProgramId: studyProgram.id,
					name: university.name,
					slug: university.slug,
					logo: university.logo,
					studyProgram: studyProgram.name,
					score: universityStudyProgram.averageScore,
					location: university.location,
					rank: university.rank,
				})
				.from(university)
				.innerJoin(universityStudyProgram, eq(university.id, universityStudyProgram.universityId))
				.innerJoin(studyProgram, eq(universityStudyProgram.studyProgramId, studyProgram.id))
				.where(
					and(
						eq(university.isActive, true),
						eq(universityStudyProgram.isActive, true),
						idCursorWhere(universityStudyProgram.id, query),
						query.search
							? or(
									ilike(university.name, `%${escapeLikePattern(query.search)}%`),
									ilike(studyProgram.name, `%${escapeLikePattern(query.search)}%`),
								)
							: undefined,
					),
				)
				.orderBy(idOrder(universityStudyProgram.id, query.isBackward))
				.limit(query.limit + 1);
		},

		async getStudyProgramsByUniversityId(universityId: number) {
			return client
				.select({ id: studyProgram.id, name: studyProgram.name, averageScore: universityStudyProgram.averageScore })
				.from(universityStudyProgram)
				.innerJoin(studyProgram, eq(universityStudyProgram.studyProgramId, studyProgram.id))
				.where(and(eq(universityStudyProgram.universityId, universityId), eq(universityStudyProgram.isActive, true)))
				.orderBy(studyProgram.name);
		},

		async getUniversityPrograms(query: UniversityProgramPageQuery) {
			return client
				.select(universityProgramSelect)
				.from(universityStudyProgram)
				.innerJoin(university, eq(university.id, universityStudyProgram.universityId))
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.where(
					and(
						idCursorWhere(universityStudyProgram.id, query),
						query.universityId ? eq(universityStudyProgram.universityId, query.universityId) : undefined,
						query.studyProgramId ? eq(universityStudyProgram.studyProgramId, query.studyProgramId) : undefined,
					),
				)
				.orderBy(idOrder(universityStudyProgram.id, query.isBackward))
				.limit(query.limit + 1);
		},

		async getUniversityProgramById(id: number) {
			const [row] = await client
				.select(universityProgramSelect)
				.from(universityStudyProgram)
				.innerJoin(university, eq(university.id, universityStudyProgram.universityId))
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.where(eq(universityStudyProgram.id, id))
				.limit(1);
			return row;
		},

		async getUniversityProgramYearlyDataByUniversityProgramId(universityStudyProgramId: number) {
			return client
				.select({
					id: programYearlyData.id,
					year: programYearlyData.year,
					averageGrade: programYearlyData.averageGrade,
					passingGrade: programYearlyData.passingGrade,
					applicantCount: programYearlyData.applicantCount,
					passedCount: programYearlyData.passedCount,
				})
				.from(programYearlyData)
				.where(eq(programYearlyData.universityStudyProgramId, universityStudyProgramId))
				.orderBy(desc(programYearlyData.year));
		},

		async getUniversityProgramDetailByUniversityIdAndStudyProgramId(universityId: number, studyProgramId: number) {
			const [data] = await client
				.select({
					university: {
						id: university.id,
						name: university.name,
						slug: university.slug,
						logo: university.logo,
					},
					studyProgram: {
						id: studyProgram.id,
						name: studyProgram.name,
						slug: studyProgram.slug,
						category: studyProgram.category,
						accreditation: universityStudyProgram.accreditation,
						averageScore: universityStudyProgram.averageScore,
					},
				})
				.from(university)
				.innerJoin(universityStudyProgram, eq(universityStudyProgram.universityId, university.id))
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.where(and(eq(university.id, universityId), eq(studyProgram.id, studyProgramId)));

			return data;
		},

		async getUniversityProgramByUniversityIdAndStudyProgramId(universityId: number, studyProgramId: number) {
			const [row] = await client
				.select({ id: universityStudyProgram.id })
				.from(universityStudyProgram)
				.where(
					and(
						eq(universityStudyProgram.universityId, universityId),
						eq(universityStudyProgram.studyProgramId, studyProgramId),
					),
				)
				.limit(1);
			return row;
		},

		async createUniversityProgram(data: UniversityProgramData) {
			const [row] = await client
				.insert(universityStudyProgram)
				.values({
					universityId: data.universityId,
					studyProgramId: data.studyProgramId,
					tuition: data.tuition ?? null,
					capacity: data.capacity ?? null,
					accreditation: data.accreditation ?? null,
					averageScore: data.averageScore,
				})
				.returning();
			return row;
		},

		async updateUniversityProgram(
			id: number,
			patch: Partial<
				Pick<
					typeof universityStudyProgram.$inferInsert,
					"tuition" | "capacity" | "accreditation" | "averageScore" | "isActive"
				>
			>,
		) {
			const [row] = await client
				.update(universityStudyProgram)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(universityStudyProgram.id, id))
				.returning();
			return row;
		},

		async deleteUniversityProgram(id: number) {
			const [row] = await client.delete(universityStudyProgram).where(eq(universityStudyProgram.id, id)).returning();
			return row;
		},

		async upsertUniversityProgramYearlyData(data: {
			universityStudyProgramId: number;
			year: number;
			averageGrade?: number;
			passingGrade?: number;
			applicantCount?: number;
			passedCount?: number;
		}) {
			const fields = {
				averageGrade: data.averageGrade ?? null,
				passingGrade: data.passingGrade ?? null,
				applicantCount: data.applicantCount ?? null,
				passedCount: data.passedCount ?? null,
			};
			const [row] = await client
				.insert(programYearlyData)
				.values({ universityStudyProgramId: data.universityStudyProgramId, year: data.year, ...fields })
				.onConflictDoUpdate({
					target: [programYearlyData.universityStudyProgramId, programYearlyData.year],
					set: { ...fields, updatedAt: new Date() },
				})
				.returning({ id: programYearlyData.id });
			return row;
		},

		async deleteUniversityProgramYearlyData(ref: { universityStudyProgramId: number; year: number }) {
			const [row] = await client
				.delete(programYearlyData)
				.where(
					and(
						eq(programYearlyData.universityStudyProgramId, ref.universityStudyProgramId),
						eq(programYearlyData.year, ref.year),
					),
				)
				.returning({ id: programYearlyData.id });
			return row;
		},

		async getUniversityProgramYearlyDataByUniversityId(universityId: number) {
			return client
				.select({
					programId: studyProgram.id,
					programName: studyProgram.name,
					programCategory: studyProgram.category,
					tuition: universityStudyProgram.tuition,
					capacity: universityStudyProgram.capacity,
					accreditation: universityStudyProgram.accreditation,
					averageScore: universityStudyProgram.averageScore,
					year: programYearlyData.year,
					averageGrade: programYearlyData.averageGrade,
					passingGrade: programYearlyData.passingGrade,
					applicantCount: programYearlyData.applicantCount,
					passedCount: programYearlyData.passedCount,
				})
				.from(universityStudyProgram)
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.leftJoin(programYearlyData, eq(programYearlyData.universityStudyProgramId, universityStudyProgram.id))
				.where(and(eq(universityStudyProgram.universityId, universityId), eq(universityStudyProgram.isActive, true)))
				.orderBy(desc(programYearlyData.year), studyProgram.name);
		},
	};
}

export type UniversityRepository = ReturnType<typeof createUniversityRepository>;
