import { ROLES } from "@bimbelbeta/contract/common/roles";
import { AdminChip, AdminMeta, AdminStatus } from "@/components/admin/admin-status";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { useUsersList } from "../-hooks/use-users-list";
import { roleConfig } from "../-utils";

export function UsersToolbar() {
	const { searchInput, role, isPremium, handleSearch, handleRoleChange, handlePremiumChange, handleReset } =
		useUsersList();
	const hasFilters = Boolean(searchInput || role || isPremium !== undefined);
	const roleOptions = [ROLES.USER, ROLES.ADMIN, ROLES.SUPER_ADMIN] as const;

	return (
		<SearchInput
			value={searchInput}
			onChange={handleSearch}
			placeholder="Cari nama atau email..."
			onReset={hasFilters ? handleReset : undefined}
			filters={
				<FilterMenu
					fields={[
						{
							key: "role",
							label: "Role",
							value: role ?? "all",
							onValueChange: handleRoleChange,
							options: roleOptions.map((role) => ({
								value: role,
								label:
									roleConfig[role].tone === "neutral" ? (
										<AdminMeta>{roleConfig[role].label}</AdminMeta>
									) : (
										<AdminChip tone="accent">{roleConfig[role].label}</AdminChip>
									),
							})),
						},
						{
							key: "premium",
							label: "Status",
							value: isPremium === undefined ? "all" : isPremium ? "true" : "false",
							onValueChange: handlePremiumChange,
							options: [
								{ value: "true", label: <AdminStatus tone="positive">Premium</AdminStatus> },
								{ value: "false", label: <AdminMeta>Non-Premium</AdminMeta> },
							],
						},
					]}
				/>
			}
		/>
	);
}
