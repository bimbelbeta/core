import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import type { DbClient } from "@bimbelbeta/db";
import { studyProgram } from "@bimbelbeta/db/schema/university";
import { and, asc, desc, eq, gt, lt, sql } from "drizzle-orm";
import type { UniversityPageQuery } from "./repository";

export type StudyProgramRecord = typeof studyProgram.$inferSelect;
export type StudyProgramRecordRow = {
	id: number;
	name: string;
	slug: string;
	description: string | null;
	category: StudyProgramCategory | null;
};

export type StudyProgramPageQuery = UniversityPageQuery & { category?: StudyProgramCategory };

const studyProgramColumns = {
	id: studyProgram.id,
	name: studyProgram.name,
	slug: studyProgram.slug,
	description: studyProgram.description,
	category: studyProgram.category,
};

export function createStudyProgramRepository(client: DbClient) {
	return {
		async getStudyPrograms(query: StudyProgramPageQuery): Promise<StudyProgramRecordRow[]> {
			return client
				.select(studyProgramColumns)
				.from(studyProgram)
				.where(
					and(
						query.cursorId !== undefined
							? query.isBackward
								? lt(studyProgram.id, query.cursorId)
								: gt(studyProgram.id, query.cursorId)
							: undefined,
						query.search ? sql`${studyProgram.name} ILIKE ${`%${query.search}%`}` : undefined,
						query.category ? eq(studyProgram.category, query.category) : undefined,
					),
				)
				.orderBy(query.isBackward ? desc(studyProgram.id) : asc(studyProgram.id))
				.limit(query.limit + 1);
		},

		async getStudyProgramById(id: number): Promise<StudyProgramRecordRow | undefined> {
			const [row] = await client.select(studyProgramColumns).from(studyProgram).where(eq(studyProgram.id, id)).limit(1);
			return row;
		},

		async getStudyProgramIdBySlug(slug: string): Promise<{ id: number } | undefined> {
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
		}): Promise<StudyProgramRecord | undefined> {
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
		): Promise<StudyProgramRecord | undefined> {
			const [row] = await client
				.update(studyProgram)
				.set({ ...patch, updatedAt: new Date() })
				.where(eq(studyProgram.id, id))
				.returning();
			return row;
		},

		async deleteStudyProgram(id: number): Promise<StudyProgramRecord | undefined> {
			const [row] = await client.delete(studyProgram).where(eq(studyProgram.id, id)).returning();
			return row;
		},
	};
}

export type StudyProgramRepository = ReturnType<typeof createStudyProgramRepository>;
