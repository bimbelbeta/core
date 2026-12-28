import type { contract } from "@bimbelbeta/contract";
import type { ImplementerInternalWithMiddlewares } from "@orpc/server";
import type { Context, Session } from "@/context";
import { baseImplementer } from "@/lib/router-definition/base";
import { rateLimit, requireAdmin, requireAuth, requireSuperAdmin } from "@/lib/router-definition/middleware";

type AuthedImplementer = ImplementerInternalWithMiddlewares<typeof contract, Context, Context & { session: Session }>;

// eslint-disable-next-line typescript/no-unsafe-argument -- createRatelimitMiddleware's return type leaves its output and error map types as any
export const authedImplementer: AuthedImplementer = baseImplementer.use(requireAuth).use(rateLimit);

export const adminImplementer: typeof authedImplementer = authedImplementer.use(requireAdmin);

export const superAdminImplementer: typeof authedImplementer = authedImplementer.use(requireSuperAdmin);
