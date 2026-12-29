import { USER_ROLES } from "@bimbelbeta/contract/common/enum-values";
import type { Role } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute } from "@tanstack/react-router";
import { optionalBoolean, optionalOneOf, optionalString, parsePaginationSearch } from "@/lib/search-params";
import type { PaginationSearch } from "@/lib/search-params";
import { UsersListPage } from "./-components/users-list-page";

export const Route = createFileRoute("/admin/_superadmin/users/")({
	staticData: { breadcrumb: "Pengguna" },
	component: UsersListPage,
	validateSearch: (search): PaginationSearch & { search?: string; role?: Role; isPremium?: boolean } => ({
		...parsePaginationSearch(search),
		search: optionalString(search.search),
		role: optionalOneOf(USER_ROLES, search.role),
		isPremium: optionalBoolean(search.isPremium),
	}),
});
