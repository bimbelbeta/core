import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import type { DbClient } from "@bimbelbeta/db";
import { programYearlyData, studyProgram, university, universityStudyProgram } from "@bimbelbeta/db/schema/university";
import { and, asc, desc, eq, gt, ilike, lt, or } from "drizzle-orm";
import { escapeLikePattern } from "@/lib/utils";
import type { UniversityPageQuery } from "./repository";

export type UniversityProgramRecord = typeof universityStudyProgram.$inferSelect;

export type UniversityProgramPatch = Partial<
	Pick<
		typeof universityStudyProgram.$inferInsert,
		"tuition" | "capacity" | "accreditation" | "averageScore" | "isActive"
	>
>;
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

export type UniversityProgramRow = {
	id: number;
	universityId: number;
	universityName: string;
	universitySlug: string;
	studyProgramId: number;
	studyProgramName: string;
	studyProgramCategory: StudyProgramCategory | null;
	tuition: number | null;
	capacity: number | null;
	accreditation: string | null;
	averageScore: number;
	isActive: boolean;
};

export type YearlyDataRow = {
	id: number;
	year: number;
	averageGrade: number | null;
	passingGrade: number | null;
	applicantCount: number | null;
	passedCount: number | null;
};

export type UniversityProgramData = {
	universityId: number;
	studyProgramId: number;
	tuition?: number;
	capacity?: number;
	accreditation?: string;
	averageScore?: number;
};

export type UniversityYearlyDataUpsert = {
	universityStudyProgramId: number;
	year: number;
	averageGrade?: number;
	passingGrade?: number;
	applicantCount?: number;
	passedCount?: number;
};

export type UniversityYearlyDataRef = {
	universityStudyProgramId: number;
	year: number;
};

export type UniversityProgramPageQuery = {
	limit: number;
	cursorId: number | undefined;
	isBackward: boolean;
	universityId?: number;
	studyProgramId?: number;
};

export type ProgramCardRow = {
	id: number;
	studyProgramId: number;
	name: string;
	slug: string;
	logo: string | null;
	studyProgram: string;
	score: number;
	location: string | null;
	rank: number | null;
};

export type ProgramYearlyRow = {
	programId: number;
	programName: string;
	programCategory: StudyProgramCategory | null;
	tuition: number | null;
	capacity: number | null;
	accreditation: string | null;
	year: number | null;
	averageGrade: number | null;
	passingGrade: number | null;
	applicantCount: number | null;
	passedCount: number | null;
};

export function createUniversityProgramRepository(client: DbClient) {
	return {
		async getUniversityProgramCards(query: UniversityPageQuery): Promise<ProgramCardRow[]> {
			return client
				.select({
					id: universityStudyProgram.id,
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
						query.cursorId !== undefined
							? query.isBackward
								? lt(universityStudyProgram.id, query.cursorId)
								: gt(universityStudyProgram.id, query.cursorId)
							: undefined,
						query.search && query.search.length > 0
							? or(
									ilike(university.name, `%${escapeLikePattern(query.search)}%`),
									ilike(studyProgram.name, `%${escapeLikePattern(query.search)}%`),
								)
							: undefined,
					),
				)
				.orderBy(query.isBackward ? desc(universityStudyProgram.id) : asc(universityStudyProgram.id))
				.limit(query.limit + 1);
		},

		async getStudyProgramsByUniversityId(universityId: number): Promise<{ id: number; name: string }[]> {
			return client
				.select({
					id: studyProgram.id,
					name: studyProgram.name,
				})
				.from(universityStudyProgram)
				.innerJoin(studyProgram, eq(universityStudyProgram.studyProgramId, studyProgram.id))
				.where(eq(universityStudyProgram.universityId, universityId))
				.orderBy(studyProgram.name)
				.limit(100);
		},

		async getUniversityPrograms(query: UniversityProgramPageQuery): Promise<UniversityProgramRow[]> {
			return client
				.select(universityProgramSelect)
				.from(universityStudyProgram)
				.innerJoin(university, eq(university.id, universityStudyProgram.universityId))
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.where(
					and(
						query.cursorId !== undefined
							? query.isBackward
								? lt(universityStudyProgram.id, query.cursorId)
								: gt(universityStudyProgram.id, query.cursorId)
							: undefined,
						query.universityId ? eq(universityStudyProgram.universityId, query.universityId) : undefined,
						query.studyProgramId ? eq(universityStudyProgram.studyProgramId, query.studyProgramId) : undefined,
					),
				)
				.orderBy(query.isBackward ? desc(universityStudyProgram.id) : asc(universityStudyProgram.id))
				.limit(query.limit + 1);
		},

		async getUniversityProgramById(id: number): Promise<UniversityProgramRow | undefined> {
			const [row] = await client
				.select(universityProgramSelect)
				.from(universityStudyProgram)
				.innerJoin(university, eq(university.id, universityStudyProgram.universityId))
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.where(eq(universityStudyProgram.id, id))
				.limit(1);
			return row;
		},

		async getUniversityProgramYearlyDataByUniversityProgramId(
			universityStudyProgramId: number,
		): Promise<YearlyDataRow[]> {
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

		async getUniversityProgramByUniversityIdAndStudyProgramId(
			universityId: number,
			studyProgramId: number,
		): Promise<{ id: number } | undefined> {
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

		async createUniversityProgram(data: UniversityProgramData): Promise<UniversityProgramRecord | undefined> {
			const [row] = await client
				.insert(universityStudyProgram)
				.values({
					universityId: data.universityId,
					studyProgramId: data.studyProgramId,
					tuition: data.tuition ?? null,
					capacity: data.capacity ?? null,
					accreditation: data.accreditation ?? null,
					averageScore: data.averageScore ?? 500,
				})
				.returning();
			return row;
		},

		async updateUniversityProgram(
			id: number,
			patch: UniversityProgramPatch,
		): Promise<UniversityProgramRecord | undefined> {
			const [row] = await client
				.update(universityStudyProgram)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(universityStudyProgram.id, id))
				.returning();
			return row;
		},

		async deleteUniversityProgram(id: number): Promise<UniversityProgramRecord | undefined> {
			const [row] = await client.delete(universityStudyProgram).where(eq(universityStudyProgram.id, id)).returning();
			return row;
		},

		async upsertUniversityProgramYearlyData(data: UniversityYearlyDataUpsert): Promise<{ id: number } | undefined> {
			const [row] = await client
				.insert(programYearlyData)
				.values({
					universityStudyProgramId: data.universityStudyProgramId,
					year: data.year,
					averageGrade: data.averageGrade ?? null,
					passingGrade: data.passingGrade ?? null,
					applicantCount: data.applicantCount ?? null,
					passedCount: data.passedCount ?? null,
				})
				.onConflictDoUpdate({
					target: [programYearlyData.universityStudyProgramId, programYearlyData.year],
					set: {
						averageGrade: data.averageGrade ?? null,
						passingGrade: data.passingGrade ?? null,
						applicantCount: data.applicantCount ?? null,
						passedCount: data.passedCount ?? null,
						updatedAt: new Date(),
					},
				})
				.returning({
					id: programYearlyData.id,
				});
			return row;
		},

		async deleteUniversityProgramYearlyData(ref: UniversityYearlyDataRef): Promise<{ id: number } | undefined> {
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

		async getUniversityProgramYearlyDataByUniversityId(universityId: number): Promise<ProgramYearlyRow[]> {
			return client
				.select({
					programId: studyProgram.id,
					programName: studyProgram.name,
					programCategory: studyProgram.category,
					tuition: universityStudyProgram.tuition,
					capacity: universityStudyProgram.capacity,
					accreditation: universityStudyProgram.accreditation,
					year: programYearlyData.year,
					averageGrade: programYearlyData.averageGrade,
					passingGrade: programYearlyData.passingGrade,
					applicantCount: programYearlyData.applicantCount,
					passedCount: programYearlyData.passedCount,
				})
				.from(universityStudyProgram)
				.innerJoin(studyProgram, eq(studyProgram.id, universityStudyProgram.studyProgramId))
				.leftJoin(programYearlyData, eq(programYearlyData.universityStudyProgramId, universityStudyProgram.id))
				.where(eq(universityStudyProgram.universityId, universityId))
				.orderBy(desc(programYearlyData.year), studyProgram.name);
		},
	};
}

export type UniversityProgramRepository = ReturnType<typeof createUniversityProgramRepository>;
