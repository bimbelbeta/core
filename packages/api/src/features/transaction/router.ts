import { authedImplementer } from "@/lib/router-definition";
import { baseImplementer } from "@/lib/router-definition/base";
import { transactionNotificationRateLimit, transactionSubscribeRateLimit } from "@/lib/router-definition/middleware";
import { transactionService } from "./service";

const pub = baseImplementer;
const authed = authedImplementer;

const subscribe = authed.transaction.subscribe
	// eslint-disable-next-line typescript/no-unsafe-argument -- createRatelimitMiddleware's return type leaves its output and error map types as any
	.use(transactionSubscribeRateLimit)
	.handler(async ({ input, context }) => transactionService.subscribe(input.slug, context.session.user));

const notification = pub.transaction.notification
	// eslint-disable-next-line typescript/no-unsafe-argument -- createRatelimitMiddleware's return type leaves its output and error map types as any
	.use(transactionNotificationRateLimit)
	.handler(async ({ input }) => transactionService.processNotification(input, new Date()));

const status = authed.transaction.status.handler(async ({ input, context }) =>
	transactionService.getTransactionStatus(input.orderId, context.session.user),
);

export const transactionRouter = {
	subscribe,
	notification,
	status,
};
