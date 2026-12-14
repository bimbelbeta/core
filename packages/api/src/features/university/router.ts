import { authedImplementer } from "@/lib/router-definition";
import { universityService } from "./service";

const authed = authedImplementer;

const listPrograms = authed.university.listPrograms.handler(async ({ input }) => {
	return universityService.getUniversityProgramCards(input);
});

const list = authed.university.list.handler(async ({ input }) => {
	return universityService.getUniversityCards(input);
});

const listProgramsByUniversity = authed.university.listProgramsByUniversity.handler(async ({ input }) => {
	return universityService.getStudyProgramsByUniversityId(input);
});

const find = authed.university.find.handler(async ({ input }) => {
	return universityService.getUniversityDetail(input);
});

export const universityRouter = {
	listPrograms,
	list,
	listProgramsByUniversity,
	find,
};
