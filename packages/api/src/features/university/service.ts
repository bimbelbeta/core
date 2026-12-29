import type { StudyProgramCategory } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
import { DomainError } from "@/lib/domain-error";
import { buildIdCursorPage, decodeIdPage } from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import { pickDefined } from "@/lib/utils";
import { createUniversityRepository } from "./repository";
import type { UniversityProgramData, UniversityRepository } from "./repository";

type PageServiceInput = PageInput;

export type UniversityServiceDependencies = {
	universityRepository: UniversityRepository;
};

function requireFound<T>(row: T | undefined, message: string): T {
	if (!row) throw new DomainError("NOT_FOUND", message);
	return row;
}

function assertSlugFree(owner: { id: number } | undefined, slug: string, id?: number) {
	if (owner && owner.id !== id) throw new DomainError("BAD_REQUEST", `Slug "${slug}" sudah digunakan`);
}

function toUniversityProgramView(
	row: NonNullable<Awaited<ReturnType<UniversityRepository["getUniversityProgramById"]>>>,
) {
	return {
		id: row.id,
		university: { id: row.universityId, name: row.universityName, slug: row.universitySlug },
		studyProgram: { id: row.studyProgramId, name: row.studyProgramName, category: row.studyProgramCategory },
		tuition: row.tuition,
		capacity: row.capacity,
		accreditation: row.accreditation,
		averageScore: row.averageScore,
		isActive: row.isActive,
	};
}

/** The target picker and a university's program table show everything at once, and there are over 100 state universities. */
const MAX_PICKER_ITEMS = 500;

export function createUniversityService({ universityRepository }: UniversityServiceDependencies) {
	return {
		async getUniversityDetail(input: { id: number }) {
			const [universityRow, programRows] = await Promise.all([
				universityRepository.getUniversityDetailById(input.id),
				universityRepository.getUniversityProgramYearlyDataByUniversityId(input.id),
			]);
			const university = requireFound(universityRow, "Universitas tidak ditemukan");

			const programsMap = new Map<
				number,
				{
					id: number;
					name: string;
					category: string;
					tuition: number | null;
					capacity: number | null;
					accreditation: string | null;
					averageScore: number;
					yearlyData: {
						year: number;
						averageGrade: number | null;
						passingGrade: number | null;
						applicantCount: number | null;
						passedCount: number | null;
					}[];
				}
			>();

			for (const row of programRows) {
				let program = programsMap.get(row.programId);
				if (!program) {
					program = {
						id: row.programId,
						name: row.programName,
						category: row.programCategory ?? "SAINTEK",
						tuition: row.tuition,
						capacity: row.capacity,
						accreditation: row.accreditation,
						averageScore: row.averageScore,
						yearlyData: [],
					};
					programsMap.set(row.programId, program);
				}
				if (row.year !== null) {
					program.yearlyData.push({
						year: row.year,
						averageGrade: row.averageGrade,
						passingGrade: row.passingGrade,
						applicantCount: row.applicantCount,
						passedCount: row.passedCount,
					});
				}
			}

			return { university, studyPrograms: Array.from(programsMap.values()) };
		},

		async getUniversityForAdmin(input: { id: number }) {
			return requireFound(await universityRepository.getUniversityById(input.id), "Universitas tidak ditemukan");
		},

		async createUniversity(input: Parameters<UniversityRepository["createUniversity"]>[0]) {
			assertSlugFree(await universityRepository.getUniversityIdBySlug(input.slug), input.slug);
			const created = await universityRepository.createUniversity(input);
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat universitas");
			return { message: "Universitas berhasil dibuat", id: created.id };
		},

		async updateUniversity(input: {
			id: number;
			name?: string;
			slug?: string;
			logo?: string | null;
			description?: string | null;
			location?: string | null;
			website?: string | null;
			rank?: number | null;
			isActive?: boolean;
		}) {
			const { id, ...fields } = input;
			if (fields.slug) assertSlugFree(await universityRepository.getUniversityIdBySlug(fields.slug), fields.slug, id);
			requireFound(await universityRepository.updateUniversity(id, pickDefined(fields)), "Universitas tidak ditemukan");
			return { message: "Universitas berhasil diperbarui" };
		},

		async deleteUniversity(input: { id: number }) {
			requireFound(await universityRepository.deleteUniversity(input.id), "Universitas tidak ditemukan");
			return { message: "Universitas berhasil dihapus" };
		},

		async getStudyProgram(input: { id: number }) {
			return requireFound(await universityRepository.getStudyProgramById(input.id), "Program studi tidak ditemukan");
		},

		async createStudyProgram(input: Parameters<UniversityRepository["createStudyProgram"]>[0]) {
			assertSlugFree(await universityRepository.getStudyProgramIdBySlug(input.slug), input.slug);
			const created = await universityRepository.createStudyProgram(input);
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat program studi");
			return { message: "Program studi berhasil dibuat", id: created.id };
		},

		async updateStudyProgram(input: {
			id: number;
			name?: string;
			slug?: string;
			description?: string;
			category?: StudyProgramCategory;
		}) {
			const { id, ...fields } = input;
			if (fields.slug) assertSlugFree(await universityRepository.getStudyProgramIdBySlug(fields.slug), fields.slug, id);
			requireFound(
				await universityRepository.updateStudyProgram(id, pickDefined(fields)),
				"Program studi tidak ditemukan",
			);
			return { message: "Program studi berhasil diperbarui" };
		},

		async deleteStudyProgram(input: { id: number }) {
			requireFound(await universityRepository.deleteStudyProgram(input.id), "Program studi tidak ditemukan");
			return { message: "Program studi berhasil dihapus" };
		},

		async getUniversityProgram(input: { id: number }) {
			const [linkRow, yearlyData] = await Promise.all([
				universityRepository.getUniversityProgramById(input.id),
				universityRepository.getUniversityProgramYearlyDataByUniversityProgramId(input.id),
			]);
			const link = requireFound(linkRow, "Program universitas tidak ditemukan");
			return { ...toUniversityProgramView(link), yearlyData };
		},

		async createUniversityProgram(input: UniversityProgramData) {
			const existing = await universityRepository.getUniversityProgramByUniversityIdAndStudyProgramId(
				input.universityId,
				input.studyProgramId,
			);
			if (existing) throw new DomainError("BAD_REQUEST", "Program universitas sudah ada");
			const created = await universityRepository.createUniversityProgram(input);
			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat program universitas");
			return { message: "Program universitas berhasil dibuat", id: created.id };
		},

		async updateUniversityProgram(input: {
			id: number;
			tuition?: number | null;
			capacity?: number | null;
			accreditation?: string | null;
			averageScore?: number;
			isActive?: boolean;
		}) {
			const { id, ...fields } = input;
			requireFound(
				await universityRepository.updateUniversityProgram(id, pickDefined(fields)),
				"Program universitas tidak ditemukan",
			);
			return { message: "Program universitas berhasil diperbarui" };
		},

		async deleteUniversityProgram(input: { id: number }) {
			requireFound(await universityRepository.deleteUniversityProgram(input.id), "Program universitas tidak ditemukan");
			return { message: "Program universitas berhasil dihapus" };
		},

		async upsertUniversityProgramYearlyData(input: {
			id: number;
			year: number;
			averageGrade?: number;
			passingGrade?: number;
			applicantCount?: number;
			passedCount?: number;
		}) {
			const { id: universityStudyProgramId, ...rest } = input;
			const stored = await universityRepository.upsertUniversityProgramYearlyData({
				universityStudyProgramId,
				...rest,
			});
			if (!stored) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat data tahunan");
			return { message: "Data tahunan berhasil disimpan", id: stored.id };
		},

		async deleteUniversityProgramYearlyData(input: { id: number; year: number }) {
			requireFound(
				await universityRepository.deleteUniversityProgramYearlyData({
					universityStudyProgramId: input.id,
					year: input.year,
				}),
				"Data tahunan tidak ditemukan",
			);
			return { message: "Data tahunan berhasil dihapus" };
		},

		async getUniversityCards(input: PageServiceInput & { search?: string }) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 20, MAX_PICKER_ITEMS);
			const rows = await universityRepository.getUniversityCards({ limit, cursorId, isBackward, search: input.search });
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async getUniversityProgramCards(input: PageServiceInput & { search?: string }) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input);
			const rows = await universityRepository.getUniversityProgramCards({
				limit,
				cursorId,
				isBackward,
				search: input.search,
			});
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async getStudyProgramsByUniversityId(input: { universityId: number }) {
			return { items: await universityRepository.getStudyProgramsByUniversityId(input.universityId) };
		},

		async getUniversitiesForAdmin(input: PageServiceInput & { search?: string; isActive?: boolean }) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input);
			const { rows, totalCount } = await universityRepository.getUniversitiesForAdmin({
				limit,
				cursorId,
				isBackward,
				search: input.search,
				isActive: input.isActive,
			});
			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);
			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async getStudyPrograms(input: PageServiceInput & { search?: string; category?: StudyProgramCategory }) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input);
			const rows = await universityRepository.getStudyPrograms({
				limit,
				cursorId,
				isBackward,
				search: input.search,
				category: input.category,
			});
			return buildIdCursorPage(rows, limit, isBackward, hasCursor);
		},

		async getUniversityPrograms(input: PageServiceInput & { universityId?: number; studyProgramId?: number }) {
			const { limit, backward: isBackward, cursorId, hasCursor } = decodeIdPage(input, 20, MAX_PICKER_ITEMS);
			const rows = await universityRepository.getUniversityPrograms({
				limit,
				cursorId,
				isBackward,
				universityId: input.universityId,
				studyProgramId: input.studyProgramId,
			});
			const { items, pageInfo } = buildIdCursorPage(rows, limit, isBackward, hasCursor);
			return { items: items.map(toUniversityProgramView), pageInfo };
		},
	};
}

export const universityService = createUniversityService({
	universityRepository: createUniversityRepository(db),
});
