import { type } from "arktype";
import { ROLES, USER_ROLES } from "@/common/enum-values";
import type { Role } from "@/common/enum-values";

export { ROLES };
export type { Role };

export const RoleSchema = type.enumerated(...USER_ROLES);
