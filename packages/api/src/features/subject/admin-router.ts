import { adminImplementer } from "@/lib/router-definition";
import { subjectService } from "./service";

const admin = adminImplementer;

const create = admin.admin.subject.create.handler(async ({ input }) => subjectService.createSubject(input));

const update = admin.admin.subject.update.handler(async ({ input }) => subjectService.updateSubject(input));

const remove = admin.admin.subject.remove.handler(async ({ input }) => subjectService.removeSubject(input));

const reorder = admin.admin.subject.reorder.handler(async ({ input }) => subjectService.reorderSubjects(input));

export const adminSubjectRouter = {
	create,
	update,
	remove,
	reorder,
};
