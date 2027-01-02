import { USER_ROLES } from "@bimbelbeta/contract/common/constants";
import type { Role } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearchParams } from "@/lib/search-params";
import {
	parseOptionalBoolean,
	parseOptionalEnum,
	parseOptionalString,
	parsePaginationSearch,
} from "@/lib/search-params";
import { UsersListPage } from "./-components/users-list-page";

interface UsersSearchParams extends PaginationSearchParams {
	search?: string;
	role?: Role;
	isPremium?: boolean;
}

export const Route = createFileRoute("/admin/_superadmin/users/")({
	staticData: { breadcrumb: "Pengguna" },
	component: UsersListPage,
	validateSearch: (rawSearch: Record<string, unknown>): UsersSearchParams => ({
		...parsePaginationSearch(rawSearch),
		search: parseOptionalString(rawSearch.search),
		role: parseOptionalEnum(USER_ROLES, rawSearch.role),
		isPremium: parseOptionalBoolean(rawSearch.isPremium),
	}),
});
