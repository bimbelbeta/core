import { type } from "arktype";
import { ROLES, USER_ROLES } from "./constants";
import type { Role } from "./constants";

export type { Role };
export { ROLES };

export const RoleSchema = type.enumerated(...USER_ROLES);
