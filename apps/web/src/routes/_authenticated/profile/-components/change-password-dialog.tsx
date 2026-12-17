import { useForm } from "@tanstack/react-form";
import { type } from "arktype";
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
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { PasswordField } from "@/routes/_auth/-components/password-field";

const PASSWORD_MISMATCH_MESSAGE = "Password tidak sama. Silakan cek ulang.";

const changePasswordSchema = type({
	currentPassword: type("string > 0").configure({ message: "Password saat ini wajib diisi" }),
	newPassword: type("string >= 8").configure({ message: "Password baru harus memiliki minimal 8 karakter" }),
	confirmPassword: type("string >= 8").configure({ message: "Konfirmasi password harus memiliki minimal 8 karakter" }),
}).narrow((data, ctx) => {
	if (data.newPassword === data.confirmPassword) return true;
	return ctx.reject({
		expected: "password yang sama",
		actual: "berbeda",
		path: ["confirmPassword"],
		message: PASSWORD_MISMATCH_MESSAGE,
	});
});

interface ChangePasswordDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent showCloseButton>
				<DialogHeader>
					<DialogTitle>Ubah password</DialogTitle>
				</DialogHeader>
				{open && <ChangePasswordForm onSaved={() => onOpenChange(false)} />}
			</DialogContent>
		</Dialog>
	);
}

function ChangePasswordForm({ onSaved }: { onSaved: () => void }) {
	const form = useForm({
		defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
		validators: { onSubmit: changePasswordSchema },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.changePassword({
				currentPassword: value.currentPassword,
				newPassword: value.newPassword,
				revokeOtherSessions: true,
			});
			if (error) {
				toast.error(
					error.code === "INVALID_PASSWORD"
						? "Password saat ini salah."
						: error.message || "Gagal mengubah password. Silakan coba lagi.",
				);
				return;
			}
			toast.success("Password berhasil diubah");
			onSaved();
		},
	});

	return (
		<form
			action={() => {
				form.handleSubmit();
			}}
		>
			<DialogBody>
				<div className="flex flex-col gap-4">
					<DialogDescription>Sesi di perangkat lain akan dikeluarkan setelah password diubah.</DialogDescription>
					<form.Field name="currentPassword">
						{(field) => (
							<PasswordField
								name={field.name}
								label="Password Saat Ini"
								autoComplete="current-password"
								value={field.state.value}
								onBlur={field.handleBlur}
								onValueChange={field.handleChange}
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>
					<form.Field name="newPassword">
						{(field) => (
							<PasswordField
								name={field.name}
								label="Password Baru"
								placeholder="Minimal 8 karakter"
								autoComplete="new-password"
								value={field.state.value}
								onBlur={field.handleBlur}
								onValueChange={field.handleChange}
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>
					<form.Field
						name="confirmPassword"
						validators={{
							onChangeListenTo: ["newPassword"],
							onChange: ({ value, fieldApi }) =>
								value && value !== fieldApi.form.getFieldValue("newPassword") ? PASSWORD_MISMATCH_MESSAGE : undefined,
						}}
					>
						{(field) => (
							<PasswordField
								name={field.name}
								label="Ulangi Password Baru"
								placeholder="Ulangi password baru"
								autoComplete="new-password"
								value={field.state.value}
								onBlur={field.handleBlur}
								onValueChange={field.handleChange}
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>
				</div>
			</DialogBody>
			<DialogFooter>
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<Button type="submit" variant="auth" isPending={isSubmitting}>
							Simpan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
