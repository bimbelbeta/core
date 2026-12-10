import { baseImplementer } from "@/lib/router-definition/base";
import { rateLimit, requireAdmin, requireAuth, requireSuperAdmin } from "@/lib/router-definition/middleware";

export const authedImplementer = baseImplementer.use(requireAuth).use(rateLimit);

export const adminImplementer = authedImplementer.use(requireAdmin);

export const superAdminImplementer = authedImplementer.use(requireSuperAdmin);
