import { userRole } from "@bimbelbeta/db/schema/auth";
import { type } from "arktype";

export type Role = (typeof userRole.enumValues)[number];

export const ROLES = {
	USER: "user",
	ADMIN: "admin",
	SUPER_ADMIN: "superadmin",
} as const satisfies Record<string, Role>;

export const RoleSchema = type.enumerated(...userRole.enumValues);
