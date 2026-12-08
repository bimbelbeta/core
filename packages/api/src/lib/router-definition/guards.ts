import { type Role, ROLES } from "@bimbelbeta/contract/common/roles";

type GuardErrors = {
	UNAUTHORIZED: () => Error;
};

export function assertAdmin(role: Role | undefined, errors: GuardErrors): void {
	if (role !== ROLES.ADMIN && role !== ROLES.SUPER_ADMIN) throw errors.UNAUTHORIZED();
}

export function assertSuperAdmin(role: Role | undefined, errors: GuardErrors): void {
	if (role !== ROLES.SUPER_ADMIN) throw errors.UNAUTHORIZED();
}
