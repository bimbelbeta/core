import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { ROLES } from "@bimbelbeta/contract/common/roles";
import { createRatelimitMiddleware } from "@orpc/experimental-ratelimit";
import type { Session } from "@/context";
import { bareImplementer } from "@/lib/router-definition/base";
import { assertAdmin, assertSuperAdmin } from "@/lib/router-definition/guards";
import { getFreeRatelimiter, getNoOpRatelimiter, getPremiumRatelimiter } from "@/lib/router-definition/rate-limiter";

// Runs after requireAuth, which guarantees a session.
export const rateLimit = createRatelimitMiddleware<{ session: Session }>({
	limiter: ({ context }) => {
		const role = context.session.user.role;
		if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) return getNoOpRatelimiter();
		return hasActivePremium(context.session.user.premiumExpiresAt) ? getPremiumRatelimiter() : getFreeRatelimiter();
	},
	key: ({ context }) => context.session.user.id,
});

export const requireAdmin = bareImplementer.middleware(async ({ context, next, errors }) => {
	assertAdmin(context.session?.user.role, errors);

	return next();
});

export const requireSuperAdmin = bareImplementer.middleware(async ({ context, next, errors }) => {
	assertSuperAdmin(context.session?.user.role, errors);

	return next();
});

export const requireAuth = bareImplementer.middleware(async ({ context, next, errors }) => {
	const session = context.session;
	if (!session?.user) throw errors.UNAUTHORIZED();

	return next({
		context: {
			session,
		},
	});
});
