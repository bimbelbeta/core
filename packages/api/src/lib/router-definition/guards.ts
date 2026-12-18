import { ROLES } from "@bimbelbeta/contract/common/roles";
import type { Role } from "@bimbelbeta/contract/common/roles";

type GuardErrors = {
	FORBIDDEN: () => Error;
};

export function assertAdmin(role: Role | undefined, errors: GuardErrors): void {
	if (role !== ROLES.ADMIN && role !== ROLES.SUPER_ADMIN) throw errors.FORBIDDEN();
}

export function assertSuperAdmin(role: Role | undefined, errors: GuardErrors): void {
	if (role !== ROLES.SUPER_ADMIN) throw errors.FORBIDDEN();
}
