import { ROLES } from "@bimbelbeta/contract/common/roles";
import type { Role } from "@bimbelbeta/contract/common/roles";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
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
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { isValidRole } from "../-utils";

interface EditRoleDialogProps {
	userId: string;
	userName: string;
	currentRole: Role;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function EditRoleDialog({ userId, userName, currentRole, open, onOpenChange, onSuccess }: EditRoleDialogProps) {
	const [role, setRole] = useState(currentRole);

	const updateMutation = useMutation(
		orpc.admin.users.update.mutationOptions({
			onSuccess: () => {
				toast.success("Role berhasil diperbarui");
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) setRole(currentRole);
				onOpenChange(value);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Edit role</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>Ubah role untuk user "{userName}"</DialogDescription>
					<AdminFieldRow label="Role baru" htmlFor="edit-role" hint={`Saat ini ${currentRole}`}>
						<Select
							value={role}
							onValueChange={(val) => {
								if (isValidRole(val)) setRole(val);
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
					<Button
						size="xs"
						isPending={updateMutation.isPending}
						onClick={() => updateMutation.mutate({ userId, role })}
						disabled={role === currentRole}
					>
						Simpan
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
