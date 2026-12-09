import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { Typography } from "@/components/ui/typography";
import { UsersTable } from "./users-table";
import { UsersToolbar } from "./users-toolbar";

export function UsersListPage() {
	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<Typography variant="title">Pengguna</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<UsersToolbar />
				<UsersTable />
			</AdminPageContent>
		</AdminPageRoot>
	);
}
