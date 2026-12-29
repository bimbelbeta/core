import { authedImplementer } from "@/lib/router-definition";
import { referralRedeemRateLimit } from "@/lib/router-definition/middleware";
import { referralService } from "./service";

const authed = authedImplementer;

const redeem = authed.referral.redeem
	// eslint-disable-next-line typescript/no-unsafe-argument -- createRatelimitMiddleware's return type leaves its output and error map types as any
	.use(referralRedeemRateLimit)
	.handler(async ({ input, context }) => referralService.redeemReferralCode(input, context.session.user));

export const referralRouter = {
	redeem,
};
