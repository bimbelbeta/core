import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
import { DomainError } from "@/lib/domain-error";
import { buildIdCursorPage, decodeIdPage } from "@/lib/pagination/cursor";
import { pickDefined } from "@/lib/utils";
import { createUniversityRepository, type UniversityRepository } from "./repository";
import { createStudyProgramRepository, type StudyProgramRepository } from "./study-program.repository";
import {
	createUniversityProgramRepository,
	type UniversityProgramData,
	type UniversityProgramRepository,
} from "./university-program.repository";

export type PageServiceInput = {
	limit?: number;
	after?: string;
	before?: string;
};

function parseIdPage(input: PageServiceInput) {
	const { limit, backward, cursorId, hasCursor } = decodeIdPage(input);
	return { limit, isBackward: backward, cursorId, hasCursor };
}

export type UpdateUniversityServiceInput = {
	id: number;
	name?: string;
	slug?: string;
	logo?: string;
	description?: string;
	location?: string;
	website?: string;
	rank?: number;
	isActive?: boolean;
};

export type CreateUniversityServiceInput = {
	name: string;
	slug: string;
	logo?: string;
	description?: string;
	location?: string;
	website?: string;
	rank?: number;
};

export type CreateStudyProgramServiceInput = {
	name: string;
	slug: string;
	description?: string;
	category: StudyProgramCategory;
};

export type UpdateStudyProgramServiceInput = {
	id: number;
	name?: string;
	slug?: string;
	description?: string;
	category?: StudyProgramCategory;
};

export type UpdateUniversityProgramServiceInput = {
	id: number;
	tuition?: number;
	capacity?: number;
	accreditation?: string;
	averageScore?: number;
	isActive?: boolean;
};

export type UpsertYearlyDataServiceInput = {
	id: number;
	year: number;
	averageGrade?: number;
	passingGrade?: number;
	applicantCount?: number;
	passedCount?: number;
};

export type UniversityServiceDependencies = {
	universities: UniversityRepository;
	studyPrograms: StudyProgramRepository;
	universityPrograms: UniversityProgramRepository;
};

function assertSlugFree(owner: { id: number } | undefined, slug: string, id?: number) {
	if (owner && owner.id !== id) throw new DomainError("BAD_REQUEST", `Slug "${slug}" sudah digunakan`);
}

export function createUniversityService({
	universities,
	studyPrograms,
	universityPrograms,
}: UniversityServiceDependencies) {
	return {
		async findUniversity(input: { id: number }) {
			const university = await universities.findUniversityDetail(input.id);
			if (!university) {
				throw new DomainError("NOT_FOUND", "Universitas tidak ditemukan");
			}

			const programRows = await universityPrograms.listProgramYearlyRowsByUniversity(input.id);

			const programsMap = new Map<
				number,
				{
					id: number;
					name: string;
					category: string;
					tuition: number | null;
					capacity: number | null;
					accreditation: string | null;
					yearlyData: Array<{
						year: number;
						averageGrade: number | null;
						passingGrade: number | null;
						applicantCount: number | null;
						passedCount: number | null;
					}>;
				}
			>();

			for (const programRow of programRows) {
				const existing = programsMap.get(programRow.programId);

				if (existing) {
					if (programRow.year !== null) {
						existing.yearlyData.push({
							year: programRow.year,
							averageGrade: programRow.averageGrade,
							passingGrade: programRow.passingGrade,
							applicantCount: programRow.applicantCount,
							passedCount: programRow.passedCount,
						});
					}
				} else {
					programsMap.set(programRow.programId, {
						id: programRow.programId,
						name: programRow.programName,
						category: programRow.programCategory ?? "SAINTEK",
						tuition: programRow.tuition,
						capacity: programRow.capacity,
						accreditation: programRow.accreditation,
						yearlyData:
							programRow.year !== null
								? [
										{
											year: programRow.year,
											averageGrade: programRow.averageGrade,
											passingGrade: programRow.passingGrade,
											applicantCount: programRow.applicantCount,
											passedCount: programRow.passedCount,
										},
									]
								: [],
					});
				}
			}

			return {
				university: {
					id: university.id,
					name: university.name,
					slug: university.slug,
					logo: university.logo,
					description: university.description,
					location: university.location,
					website: university.website,
					rank: university.rank,
				},
				studyPrograms: Array.from(programsMap.values()),
			};
		},

		async findAdminUniversity(input: { id: number }) {
			const record = await universities.findUniversity(input.id);
			if (!record) {
				throw new DomainError("NOT_FOUND", "Universitas tidak ditemukan");
			}
			return record;
		},

		async createUniversity(input: CreateUniversityServiceInput) {
			assertSlugFree(await universities.findUniversityIdBySlug(input.slug), input.slug);
			const created = await universities.createUniversity(input);
			if (!created) {
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat universitas");
			}
			return { message: "Universitas berhasil dibuat", id: created.id };
		},

		async updateUniversity(input: UpdateUniversityServiceInput) {
			const { id, ...fields } = input;
			if (fields.slug) assertSlugFree(await universities.findUniversityIdBySlug(fields.slug), fields.slug, id);
			const updated = await universities.updateUniversity(id, pickDefined(fields));
			if (!updated) {
				throw new DomainError("NOT_FOUND", "Universitas tidak ditemukan");
			}
			return { message: "Universitas berhasil diperbarui" };
		},

		async deleteUniversity(input: { id: number }) {
			const deleted = await universities.deleteUniversity(input.id);
			if (!deleted) {
				throw new DomainError("NOT_FOUND", "Universitas tidak ditemukan");
			}
			return { message: "Universitas berhasil dihapus" };
		},

		async findStudyProgram(input: { id: number }) {
			const record = await studyPrograms.findStudyProgram(input.id);
			if (!record) {
				throw new DomainError("NOT_FOUND", "Program studi tidak ditemukan");
			}
			return record;
		},

		async createStudyProgram(input: CreateStudyProgramServiceInput) {
			assertSlugFree(await studyPrograms.findStudyProgramIdBySlug(input.slug), input.slug);
			const created = await studyPrograms.createStudyProgram(input);
			if (!created) {
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat program studi");
			}
			return { message: "Program studi berhasil dibuat", id: created.id };
		},

		async updateStudyProgram(input: UpdateStudyProgramServiceInput) {
			const { id, ...fields } = input;
			if (fields.slug) assertSlugFree(await studyPrograms.findStudyProgramIdBySlug(fields.slug), fields.slug, id);
			const updated = await studyPrograms.updateStudyProgram(id, pickDefined(fields));
			if (!updated) {
				throw new DomainError("NOT_FOUND", "Program studi tidak ditemukan");
			}
			return { message: "Program studi berhasil diperbarui" };
		},

		async deleteStudyProgram(input: { id: number }) {
			const deleted = await studyPrograms.deleteStudyProgram(input.id);
			if (!deleted) {
				throw new DomainError("NOT_FOUND", "Program studi tidak ditemukan");
			}
			return { message: "Program studi berhasil dihapus" };
		},

		async findUniversityProgram(input: { id: number }) {
			const link = await universityPrograms.findUniversityProgram(input.id);
			if (!link) {
				throw new DomainError("NOT_FOUND", "Program universitas tidak ditemukan");
			}

			const yearlyData = await universityPrograms.listUniversityProgramYearlyData(input.id);

			return {
				id: link.id,
				university: { id: link.universityId, name: link.universityName, slug: link.universitySlug },
				studyProgram: {
					id: link.studyProgramId,
					name: link.studyProgramName,
					category: link.studyProgramCategory,
				},
				tuition: link.tuition,
				capacity: link.capacity,
				accreditation: link.accreditation,
				averageScore: link.averageScore,
				isActive: link.isActive,
				yearlyData,
			};
		},

		async createUniversityProgram(input: UniversityProgramData) {
			const existing = await universityPrograms.findUniversityProgramByPair(input.universityId, input.studyProgramId);
			if (existing) {
				throw new DomainError("BAD_REQUEST", "Program universitas sudah ada");
			}

			const created = await universityPrograms.createUniversityProgram(input);
			if (!created) {
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat program universitas");
			}
			return { message: "Program universitas berhasil dibuat", id: created.id };
		},

		async updateUniversityProgram(input: UpdateUniversityProgramServiceInput) {
			const { id, ...fields } = input;
			const updated = await universityPrograms.updateUniversityProgram(id, pickDefined(fields));
			if (!updated) {
				throw new DomainError("NOT_FOUND", "Program universitas tidak ditemukan");
			}
			return { message: "Program universitas berhasil diperbarui" };
		},

		async deleteUniversityProgram(input: { id: number }) {
			const deleted = await universityPrograms.deleteUniversityProgram(input.id);
			if (!deleted) {
				throw new DomainError("NOT_FOUND", "Program universitas tidak ditemukan");
			}
			return { message: "Program universitas berhasil dihapus" };
		},

		async upsertYearlyData(input: UpsertYearlyDataServiceInput) {
			const stored = await universityPrograms.upsertYearlyData({
				universityStudyProgramId: input.id,
				year: input.year,
				averageGrade: input.averageGrade,
				passingGrade: input.passingGrade,
				applicantCount: input.applicantCount,
				passedCount: input.passedCount,
			});
			if (!stored) {
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat data tahunan");
			}
			return { message: "Data tahunan berhasil disimpan", id: stored.id };
		},

		async removeYearlyData(input: { id: number; year: number }) {
			const deleted = await universityPrograms.removeYearlyData({
				universityStudyProgramId: input.id,
				year: input.year,
			});
			if (!deleted) {
				throw new DomainError("NOT_FOUND", "Data tahunan tidak ditemukan");
			}
			return { message: "Data tahunan berhasil dihapus" };
		},

		async listUniversities(input: PageServiceInput & { search?: string }) {
			const { limit, isBackward, cursorId, hasCursor } = parseIdPage(input);
			const rows = await universities.listUniversityCards({ limit, cursorId, isBackward, search: input.search });
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async listPrograms(input: PageServiceInput & { search?: string }) {
			const { limit, isBackward, cursorId, hasCursor } = parseIdPage(input);
			const rows = await universityPrograms.listProgramCards({ limit, cursorId, isBackward, search: input.search });
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async listProgramsByUniversity(input: { universityId: number }) {
			const items = await universityPrograms.listStudyProgramsByUniversity(input.universityId);
			return { items };
		},

		async listAdminUniversities(input: PageServiceInput & { search?: string; isActive?: boolean }) {
			const { limit, isBackward, cursorId, hasCursor } = parseIdPage(input);
			const { rows, totalCount } = await universities.listAdminUniversities({
				limit,
				cursorId,
				isBackward,
				search: input.search,
				isActive: input.isActive,
			});
			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);
			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async listStudyPrograms(input: PageServiceInput & { search?: string; category?: StudyProgramCategory }) {
			const { limit, isBackward, cursorId, hasCursor } = parseIdPage(input);
			const rows = await studyPrograms.listStudyPrograms({
				limit,
				cursorId,
				isBackward,
				search: input.search,
				category: input.category,
			});
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async listUniversityPrograms(input: PageServiceInput & { universityId?: number; studyProgramId?: number }) {
			const { limit, isBackward, cursorId, hasCursor } = parseIdPage(input);
			const rows = await universityPrograms.listUniversityPrograms({
				limit,
				cursorId,
				isBackward,
				universityId: input.universityId,
				studyProgramId: input.studyProgramId,
			});
			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);

			return {
				items: items.map((row) => ({
					id: row.id,
					university: { id: row.universityId, name: row.universityName, slug: row.universitySlug },
					studyProgram: { id: row.studyProgramId, name: row.studyProgramName, category: row.studyProgramCategory },
					tuition: row.tuition,
					capacity: row.capacity,
					accreditation: row.accreditation,
					averageScore: row.averageScore,
					isActive: row.isActive,
				})),
				pageInfo,
			};
		},
	};
}

export const universityService = createUniversityService({
	universities: createUniversityRepository(db),
	studyPrograms: createStudyProgramRepository(db),
	universityPrograms: createUniversityProgramRepository(db),
});
