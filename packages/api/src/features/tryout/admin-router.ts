import { adminImplementer } from "@/lib/router-definition";
import { tryoutService } from "./service";

const admin = adminImplementer;

const create = admin.admin.tryout.create.handler(async ({ input }) => tryoutService.createTryout(input));

const duplicate = admin.admin.tryout.duplicate.handler(async ({ input }) => tryoutService.duplicateTryout(input));

const list = admin.admin.tryout.list.handler(async ({ input }) => tryoutService.getTryoutsForAdmin(input));

const find = admin.admin.tryout.find.handler(async ({ input }) => tryoutService.getTryoutForAdmin(input));

const publishCheck = admin.admin.tryout.publishCheck.handler(async ({ input }) =>
	tryoutService.getPublishWarnings(input),
);

const update = admin.admin.tryout.update.handler(async ({ input }) => tryoutService.updateTryout(input));

const remove = admin.admin.tryout.remove.handler(async ({ input }) => tryoutService.removeTryout(input));

const listAccessCodes = admin.admin.tryout.listAccessCodes.handler(async ({ input }) =>
	tryoutService.getAccessCodes(input),
);

const createAccessCode = admin.admin.tryout.createAccessCode.handler(async ({ input }) =>
	tryoutService.createAccessCode(input),
);

const updateAccessCodeStatus = admin.admin.tryout.updateAccessCodeStatus.handler(async ({ input }) =>
	tryoutService.updateAccessCodeStatus(input),
);

const listAttempts = admin.admin.tryout.attempts.list.handler(async ({ input }) => tryoutService.getAttempts(input));

const listLiveAttempts = admin.admin.tryout.attempts.live.handler(async ({ input }) =>
	tryoutService.getLiveAttempts(input),
);

const findAttempt = admin.admin.tryout.attempts.find.handler(async ({ input }) =>
	tryoutService.getAttemptForAdmin(input),
);

const reviewAttempt = admin.admin.tryout.attempts.review.handler(async ({ input }) =>
	tryoutService.getAttemptReviewForAdmin(input),
);

const exportAttempts = admin.admin.tryout.attempts.export.handler(async ({ input }) =>
	tryoutService.exportAttempts(input),
);

const findSubtest = admin.admin.tryout.subtest.find.handler(async ({ input }) => tryoutService.getSubtest(input));

const createSubtest = admin.admin.tryout.subtest.create.handler(async ({ input }) =>
	tryoutService.createSubtest(input),
);

const updateSubtest = admin.admin.tryout.subtest.update.handler(async ({ input }) =>
	tryoutService.updateSubtest(input),
);

const reorderSubtests = admin.admin.tryout.subtest.reorder.handler(async ({ input }) =>
	tryoutService.reorderSubtests(input),
);

const removeSubtest = admin.admin.tryout.subtest.remove.handler(async ({ input }) =>
	tryoutService.removeSubtest(input),
);

const listQuestions = admin.admin.tryout.questionsBulk.list.handler(async ({ input }) =>
	tryoutService.getSubtestQuestions(input),
);

const addQuestionToSubtest = admin.admin.tryout.questionsBulk.addQuestionToSubtest.handler(async ({ input }) =>
	tryoutService.addQuestionToSubtest(input),
);

const bulkAddQuestionsToSubtest = admin.admin.tryout.questionsBulk.bulkAddQuestionsToSubtest.handler(
	async ({ input }) => tryoutService.bulkAddQuestionsToSubtest(input),
);

const reorderQuestions = admin.admin.tryout.questionsBulk.reorder.handler(async ({ input }) =>
	tryoutService.reorderSubtestQuestions(input),
);

const bulkRemoveQuestionsFromSubtest = admin.admin.tryout.questionsBulk.bulkRemoveQuestionsFromSubtest.handler(
	async ({ input }) => tryoutService.bulkRemoveQuestionsFromSubtest(input),
);

const removeQuestionFromSubtest = admin.admin.tryout.questionsBulk.removeQuestionFromSubtest.handler(
	async ({ input }) => tryoutService.removeQuestionFromSubtest(input),
);

export const adminTryoutRouter = {
	create,
	duplicate,
	list,
	find,
	publishCheck,
	update,
	remove,
	listAccessCodes,
	createAccessCode,
	updateAccessCodeStatus,
	attempts: {
		list: listAttempts,
		live: listLiveAttempts,
		find: findAttempt,
		review: reviewAttempt,
		export: exportAttempts,
	},
	subtest: {
		find: findSubtest,
		create: createSubtest,
		update: updateSubtest,
		reorder: reorderSubtests,
		remove: removeSubtest,
	},
	questionsBulk: {
		list: listQuestions,
		addQuestionToSubtest,
		bulkAddQuestionsToSubtest,
		reorder: reorderQuestions,
		bulkRemoveQuestionsFromSubtest,
		removeQuestionFromSubtest,
	},
};
