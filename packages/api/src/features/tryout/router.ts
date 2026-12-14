import { authedImplementer } from "@/lib/router-definition";
import { activeSubtestService } from "./active-subtest.service";
import { tryoutReadService } from "./read.service";
import { startSubtestService } from "./start-subtest.service";
import { startTryoutService } from "./start-tryout.service";
import { submitService } from "./submit.service";

const authed = authedImplementer;

const list = authed.tryout.list.handler(async ({ input, context }) =>
	tryoutReadService.getTryouts(input, context.session.user),
);

const active = authed.tryout.active.handler(async ({ context }) =>
	tryoutReadService.getActiveAttempts(context.session.user),
);

const start = authed.tryout.start.handler(async ({ input, context }) =>
	startTryoutService.startTryout(input, context.session.user),
);

const featured = authed.tryout.featured.handler(async ({ context }) =>
	tryoutReadService.getFeaturedTryout(context.session.user),
);

const preview = authed.tryout.preview.handler(async ({ input, context }) =>
	tryoutReadService.getTryoutPreview(input, context.session.user),
);

const find = authed.tryout.find.handler(async ({ input, context }) =>
	tryoutReadService.getTryout(input, context.session.user),
);

const startSubtest = authed.tryout.startSubtest.handler(async ({ input, context }) =>
	startSubtestService.startSubtest(input.tryoutId, input.subtestId, context.session.user.id),
);

const saveAnswer = authed.tryout.saveAnswer.handler(async ({ input, context }) =>
	activeSubtestService.saveAnswer(input, context.session.user.id),
);

const toggleRaguRagu = authed.tryout.toggleRaguRagu.handler(async ({ input, context }) =>
	activeSubtestService.toggleRaguRagu(input, context.session.user.id),
);

const submitSubtest = authed.tryout.submitSubtest.handler(async ({ input, context }) =>
	submitService.submitSubtest(input, context.session.user.id),
);

const submitTryout = authed.tryout.submitTryout.handler(async ({ input, context }) =>
	submitService.submitTryout(input, context.session.user.id),
);

const history = authed.tryout.history.handler(async ({ context }) =>
	tryoutReadService.getAttemptHistory(context.session.user),
);

const result = authed.tryout.result.handler(async ({ input, context }) =>
	tryoutReadService.getAttemptResult(input, context.session.user),
);

const ranking = authed.tryout.ranking.handler(async ({ input, context }) =>
	tryoutReadService.getRankings(input, context.session.user),
);

const review = authed.tryout.review.handler(async ({ input, context }) =>
	tryoutReadService.getAttemptReview(input, context.session.user),
);

export const tryoutRouter = {
	list,
	active,
	preview,
	find,
	start,
	featured,
	startSubtest,
	saveAnswer,
	toggleRaguRagu,
	submitSubtest,
	submitTryout,
	history,
	result,
	ranking,
	review,
};
