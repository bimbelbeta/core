import { useForm } from "@tanstack/react-form";
import { type } from "arktype";
import { useState } from "react";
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
import { useDone } from "@/components/ui/use-done";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/error-message";
import { PasswordField } from "@/routes/_auth/-components/password-field";

const PASSWORD_MISMATCH_MESSAGE = "Kedua password tidak sama. Cek lagi.";

const changePasswordSchema = type({
	currentPassword: type("string > 0").configure({ message: "Password saat ini wajib diisi" }),
	newPassword: type("8 <= string <= 128").configure({
		message: "Password baru harus memiliki 8 hingga 128 karakter",
	}),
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
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [isDone, showDone] = useDone();
	const form = useForm({
		defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
		validators: { onSubmit: changePasswordSchema },
		onSubmit: async ({ value }) => {
			setSubmitError(null);
			const { error } = await authClient.changePassword({
				currentPassword: value.currentPassword,
				newPassword: value.newPassword,
				revokeOtherSessions: true,
			});
			if (error) {
				setSubmitError(getAuthErrorMessage(error));
				return;
			}
			await showDone("Password diubah");
			onSaved();
		},
	});

	return (
		<form
			action={() => {
				void form.handleSubmit();
			}}
		>
			<DialogBody>
				<div className="flex flex-col gap-4">
					<DialogDescription>Sesi di perangkat lain akan dikeluarkan setelah password diubah.</DialogDescription>
					<form.Field name="currentPassword">
						{(field) => (
							<PasswordField
								name={field.name}
								label="Password saat ini"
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
								label="Password baru"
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
								label="Ulangi password baru"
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
				<ActionError error={submitError} />
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => (
						<Button type="submit" isPending={isSubmitting} isDone={isDone}>
							Simpan
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}
