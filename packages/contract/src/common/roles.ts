import { USER_ROLES } from "@bimbelbeta/db/schema/enum-values";
import { type } from "arktype";

export type Role = (typeof USER_ROLES)[number];

export const ROLES = {
	USER: "user",
	ADMIN: "admin",
	SUPER_ADMIN: "superadmin",
} as const satisfies Record<string, Role>;

export const RoleSchema = type.enumerated(...USER_ROLES);
