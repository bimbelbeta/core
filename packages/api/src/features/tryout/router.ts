import { authedImplementer } from "@/lib/router-definition";
import { tryoutService } from "./service";

const authed = authedImplementer;

const list = authed.tryout.list.handler(async ({ input, context }) =>
	tryoutService.getTryouts(input, context.session.user),
);

const active = authed.tryout.active.handler(async ({ context }) =>
	tryoutService.getActiveAttempts(context.session.user),
);

const start = authed.tryout.start.handler(async ({ input, context }) =>
	tryoutService.startTryout(input, context.session.user),
);

const featured = authed.tryout.featured.handler(async ({ context }) =>
	tryoutService.getFeaturedTryout(context.session.user),
);

const preview = authed.tryout.preview.handler(async ({ input, context }) =>
	tryoutService.getTryoutPreview(input, context.session.user),
);

const find = authed.tryout.find.handler(async ({ input, context }) =>
	tryoutService.getTryout(input, context.session.user),
);

const startSubtest = authed.tryout.startSubtest.handler(async ({ input, context }) =>
	tryoutService.startSubtest(input.tryoutId, input.subtestId, context.session.user.id),
);

const saveAnswer = authed.tryout.saveAnswer.handler(async ({ input, context }) =>
	tryoutService.saveAnswer(input, context.session.user.id),
);

const toggleRaguRagu = authed.tryout.toggleRaguRagu.handler(async ({ input, context }) =>
	tryoutService.toggleRaguRagu(input, context.session.user.id),
);

const submitSubtest = authed.tryout.submitSubtest.handler(async ({ input, context }) =>
	tryoutService.submitSubtest(input, context.session.user.id),
);

const submitTryout = authed.tryout.submitTryout.handler(async ({ input, context }) =>
	tryoutService.submitTryout(input, context.session.user.id),
);

const history = authed.tryout.history.handler(async ({ context }) =>
	tryoutService.getAttemptHistory(context.session.user),
);

const weakestSubtests = authed.tryout.weakestSubtests.handler(async ({ input, context }) =>
	tryoutService.getWeakestSubtests(input, context.session.user),
);

const wrongQuestions = authed.tryout.wrongQuestions.handler(async ({ input, context }) =>
	tryoutService.getWrongQuestions(input, context.session.user),
);

const result = authed.tryout.result.handler(async ({ input, context }) =>
	tryoutService.getAttemptResult(input, context.session.user),
);

const ranking = authed.tryout.ranking.handler(async ({ input, context }) =>
	tryoutService.getRankings(input, context.session.user),
);

const review = authed.tryout.review.handler(async ({ input, context }) =>
	tryoutService.getAttemptReview(input, context.session.user),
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
	weakestSubtests,
	wrongQuestions,
	result,
	ranking,
	review,
};
