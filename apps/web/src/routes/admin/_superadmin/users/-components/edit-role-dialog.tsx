import { ROLES } from "@bimbelbeta/contract/common/roles";
import type { Role } from "@bimbelbeta/contract/common/roles";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";
import { isValidRole } from "../-utils";

interface EditRoleDialogProps {
	userId: string;
	userName: string;
	currentRole: Role;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => Promise<void>;
}

export function EditRoleDialog({ userId, userName, currentRole, open, onOpenChange, onSuccess }: EditRoleDialogProps) {
	const [role, setRole] = useState(currentRole);
	const [isDone, showDone] = useDone();

	const updateMutation = useMutation(
		orpc.admin.users.update.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Role diperbarui");
				onOpenChange(false);
			},
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) {
					setRole(currentRole);
					updateMutation.reset();
				}
				onOpenChange(value);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Ubah role</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>Role menentukan halaman yang bisa dibuka {userName}.</DialogDescription>
					<AdminFieldRow label="Role" htmlFor="edit-role">
						<Select
							value={role}
							onValueChange={(selectedRole) => {
								if (isValidRole(selectedRole)) setRole(selectedRole);
							}}
						>
							<SelectTrigger id="edit-role" className="w-full">
								<SelectValue placeholder="Pilih role" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={ROLES.USER}>User</SelectItem>
								<SelectItem value={ROLES.ADMIN}>Admin</SelectItem>
								<SelectItem value={ROLES.SUPER_ADMIN}>Superadmin</SelectItem>
							</SelectContent>
						</Select>
					</AdminFieldRow>
				</DialogBody>
				<DialogFooter>
					<ActionError error={updateMutation.error} />
					<Button
						size="xs"
						isPending={updateMutation.isPending}
						isDone={isDone}
						onClick={() => updateMutation.mutate({ userId, role })}
						disabled={role === currentRole}
					>
						Simpan perubahan
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
