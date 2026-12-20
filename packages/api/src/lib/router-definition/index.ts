import { baseImplementer } from "@/lib/router-definition/base";
import { rateLimit, requireAdmin, requireAuth, requireSuperAdmin } from "@/lib/router-definition/middleware";

// eslint-disable-next-line typescript/no-unsafe-argument -- createRatelimitMiddleware's return type leaves its output and error map types as any
export const authedImplementer = baseImplementer.use(requireAuth).use(rateLimit);

export const adminImplementer: typeof authedImplementer = authedImplementer.use(requireAdmin);

export const superAdminImplementer: typeof authedImplementer = authedImplementer.use(requireSuperAdmin);
