import { ROLES } from "@bimbelbeta/contract/common/roles";
import { AdminChip, AdminMeta, AdminStatus } from "@/components/admin/admin-status";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { FilterMenu } from "@/components/ui/filter-menu";
import { useUsersNavigation } from "../-hooks/use-users-navigation";
import { roleConfig } from "../-utils";

export function UsersToolbar() {
	const { searchInput, role, isPremium, handleSearch, handleRoleChange, handlePremiumChange, handleReset } =
		useUsersNavigation();
	const hasFilters = Boolean(searchInput || role || isPremium !== undefined);
	const roleOptions = [ROLES.USER, ROLES.ADMIN, ROLES.SUPER_ADMIN] as const;

	return (
		<AdminTableToolbar
			searchValue={searchInput}
			onSearchChange={handleSearch}
			searchPlaceholder="Cari nama atau email..."
			onReset={hasFilters ? handleReset : undefined}
		>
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
		</AdminTableToolbar>
	);
}
