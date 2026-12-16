import { adminImplementer } from "@/lib/router-definition";
import { universityService } from "./service";

const admin = adminImplementer;

const universities = {
	list: admin.admin.university.universities.list.handler(async ({ input }) => {
		return universityService.getUniversitiesForAdmin(input);
	}),
	find: admin.admin.university.universities.find.handler(async ({ input }) => {
		return universityService.getUniversityForAdmin(input);
	}),
	create: admin.admin.university.universities.create.handler(async ({ input }) => {
		return universityService.createUniversity(input);
	}),
	update: admin.admin.university.universities.update.handler(async ({ input }) => {
		return universityService.updateUniversity(input);
	}),
	remove: admin.admin.university.universities.remove.handler(async ({ input }) => {
		return universityService.deleteUniversity(input);
	}),
};

const studyPrograms = {
	list: admin.admin.university.studyPrograms.list.handler(async ({ input }) => {
		return universityService.getStudyPrograms(input);
	}),
	find: admin.admin.university.studyPrograms.find.handler(async ({ input }) => {
		return universityService.getStudyProgram(input);
	}),
	create: admin.admin.university.studyPrograms.create.handler(async ({ input }) => {
		return universityService.createStudyProgram(input);
	}),
	update: admin.admin.university.studyPrograms.update.handler(async ({ input }) => {
		return universityService.updateStudyProgram(input);
	}),
	remove: admin.admin.university.studyPrograms.remove.handler(async ({ input }) => {
		return universityService.deleteStudyProgram(input);
	}),
};

const universityPrograms = {
	list: admin.admin.university.universityPrograms.list.handler(async ({ input }) => {
		return universityService.getUniversityPrograms(input);
	}),
	find: admin.admin.university.universityPrograms.find.handler(async ({ input }) => {
		return universityService.getUniversityProgram(input);
	}),
	create: admin.admin.university.universityPrograms.create.handler(async ({ input }) => {
		return universityService.createUniversityProgram(input);
	}),
	update: admin.admin.university.universityPrograms.update.handler(async ({ input }) => {
		return universityService.updateUniversityProgram(input);
	}),
	remove: admin.admin.university.universityPrograms.remove.handler(async ({ input }) => {
		return universityService.deleteUniversityProgram(input);
	}),
	upsert: admin.admin.university.universityPrograms.upsert.handler(async ({ input }) => {
		return universityService.upsertUniversityProgramYearlyData(input);
	}),
	removeYearlyData: admin.admin.university.universityPrograms.removeYearlyData.handler(async ({ input }) => {
		return universityService.deleteUniversityProgramYearlyData(input);
	}),
};

export const adminUniversityRouter = {
	universities,
	studyPrograms,
	universityPrograms,
};
