import { WarningCircleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useDone } from "@/components/ui/use-done";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/error-message";
import { parseOptionalString } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { AuthAlternateLink, AuthCard, AuthShell } from "./-components/auth-shell";
import { PasswordField } from "./-components/password-field";

const RESET_PANEL = {
	title: "Pulihkan Akunmu!",
	description: "Buat password baru untuk akunmu.",
	highlights: ["Masukkan email terdaftar", "Cek link reset di emailmu", "Buat password baru"],
};

const PASSWORD_MISMATCH_MESSAGE = "Kedua password tidak sama. Cek lagi.";

const resetPasswordSchema = type({
	newPassword: type("string >= 8").configure({
		message: "Password baru harus memiliki minimal 8 karakter",
	}),
	confirmPassword: type("string >= 8").configure({
		message: "Konfirmasi password harus memiliki minimal 8 karakter",
	}),
}).narrow((data, ctx) => {
	if (data.newPassword === data.confirmPassword) return true;
	return ctx.reject({
		expected: "password yang sama",
		actual: "berbeda",
		path: ["confirmPassword"],
		message: PASSWORD_MISMATCH_MESSAGE,
	});
});

export const Route = createFileRoute("/_auth/reset-password")({
	validateSearch: (search: Record<string, unknown>): { token?: string } => ({
		token: parseOptionalString(search.token),
	}),
	head: () => ({
		meta: createMeta({
			title: "Reset password",
			description: "Atur ulang password akun Bimbel Beta kamu.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { token } = Route.useSearch();

	return <AuthShell backTo="/login">{token ? <ResetPasswordForm token={token} /> : <InvalidResetLink />}</AuthShell>;
}

function InvalidResetLink() {
	return (
		<AuthCard
			panel={RESET_PANEL}
			mobileTitle={{ lead: "Reset", rest: "Password" }}
			mobileDescription="Link reset password tidak dapat digunakan."
			title="Reset password"
			description="Link reset password tidak dapat digunakan."
		>
			<div className="mt-6 space-y-6">
				<Alert variant="destructive">
					<WarningCircleIcon className="h-5 w-5" weight="fill" />
					<AlertTitle>Link tidak valid</AlertTitle>
					<AlertDescription>Link reset password tidak valid atau sudah kedaluwarsa.</AlertDescription>
				</Alert>

				<Button className="w-full" render={<Link to="/forgot-password" />}>
					Minta link baru
				</Button>
			</div>

			<AuthAlternateLink prompt="Ingat password?" to="/login" label="Masuk sekarang" />
		</AuthCard>
	);
}

function ResetPasswordForm({ token }: { token: string }) {
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const [isDone, showDone] = useDone();

	const form = useForm({
		defaultValues: {
			newPassword: "",
			confirmPassword: "",
		},
		onSubmit: async ({ value }) => {
			setError(null);
			const { error: resetError } = await authClient.resetPassword({ newPassword: value.newPassword, token });
			if (resetError) {
				setError(getAuthErrorMessage(resetError));
				return;
			}
			await showDone("Password diubah");
			await navigate({ to: "/login" });
		},
		validators: {
			onSubmit: resetPasswordSchema,
		},
	});

	return (
		<AuthCard
			panel={RESET_PANEL}
			mobileTitle={{ lead: "Reset", rest: "Password" }}
			mobileDescription="Masukkan password baru kamu"
			title="Reset password"
			description="Buat password baru untuk akunmu."
		>
			<form
				onChange={() => setError(null)}
				action={() => {
					void form.handleSubmit();
				}}
				className="mt-6 space-y-4"
			>
				<form.Field name="newPassword">
					{(field) => (
						<PasswordField
							name={field.name}
							label="Password baru"
							placeholder="Minimal 8 karakter"
							autoComplete="new-password"
							enterKeyHint="next"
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
							enterKeyHint="done"
							value={field.state.value}
							onBlur={field.handleBlur}
							onValueChange={field.handleChange}
							errors={field.state.meta.errors}
						/>
					)}
				</form.Field>

				<form.Subscribe>
					{(state) => (
						<Button
							isPending={state.isSubmitting}
							isDone={isDone}
							type="submit"
							className="w-full"
							disabled={!state.canSubmit || state.isSubmitting}
						>
							Simpan password
						</Button>
					)}
				</form.Subscribe>
			</form>

			{error && (
				<Alert variant="destructive" className="mt-4">
					<WarningCircleIcon />
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			<AuthAlternateLink prompt="Ingat password?" to="/login" label="Masuk sekarang" />
		</AuthCard>
	);
}
