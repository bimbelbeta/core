import { WarningCircleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";
import { AuthEmailField, AuthFormField } from "./-components/auth-form-field";
import { AuthAlternateLink, AuthCard, AuthShell } from "./-components/auth-shell";
import { GoogleAuthOption } from "./-components/google-auth-option";
import { PasswordField } from "./-components/password-field";

export const Route = createFileRoute("/_auth/register")({
	head: () => ({
		meta: createMeta({
			title: "Daftar",
			description: "Buat akun baru di bimbelbeta dan mulai persiapan SNBT/UTBK kamu sekarang.",
		}),
	}),
	component: RouteComponent,
});

const REGISTER_ERROR_MAP: Record<string, string> = {
	"User already exists": "Pengguna sudah terdaftar. Gunakan email/nama yang lain.",
	"Failed to create user": "Pengguna sudah terdaftar. Gunakan email/nama yang lain.",
};

const HIGHLIGHTS = ["Tryout UTBK & TKA lengkap", "Pembahasan untuk tiap soal", "Ranking & passing grade kampus"];

const PASSWORD_MISMATCH_MESSAGE = "Password harus sama. Silakan cek ulang.";

function translateRegisterError(msg: string): string {
	for (const [key, value] of Object.entries(REGISTER_ERROR_MAP)) {
		if (msg.includes(key)) return value;
	}
	return msg;
}

const signUpSchema = type({
	name: type("string.trim").to(
		type("string >= 2").configure({
			message: "Nama harus memiliki minimal 2 karakter",
		}),
	),
	email: type("string.trim").to(
		type("string.email").configure({
			message: "Email tidak valid",
		}),
	),
	password: type("string >= 8").configure({
		message: "Password harus memiliki minimal 8 karakter",
	}),
	confirm_password: type("string >= 8").configure({
		message: "Konfirmasi password harus memiliki minimal 8 karakter",
	}),
}).narrow((data, ctx) => {
	if (data.password === data.confirm_password) return true;
	return ctx.reject({
		expected: "password yang sama",
		actual: "berbeda",
		path: ["confirm_password"],
		message: PASSWORD_MISMATCH_MESSAGE,
	});
});

function RouteComponent() {
	return (
		<AuthShell backTo="/">
			<SignUpForm />
		</AuthShell>
	);
}

function SignUpForm() {
	const navigate = useNavigate({
		from: "/",
	});
	const [error, setError] = useState<string | null>(null);
	const [submitted, setSubmitted] = useState(false);

	const form = useForm({
		defaultValues: {
			name: "",
			email: "",
			password: "",
			confirm_password: "",
		},
		onSubmit: async ({ value }) => {
			setError(null);
			setSubmitted(true);
			try {
				await authClient.signUp.email(
					{
						email: value.email.trim(),
						password: value.password,
						name: value.name.trim(),
					},
					{
						onSuccess: () => {
							navigate({
								to: "/login",
							});
						},
						onError: (ctx) => {
							setSubmitted(false);
							setError(translateRegisterError(ctx.error.message || ctx.error.statusText));
						},
					},
				);
			} catch {
				setSubmitted(false);
				setError("Terjadi kesalahan saat mendaftar. Silakan coba lagi.");
			}
		},
		validators: {
			onSubmit: signUpSchema,
		},
	});

	return (
		<AuthCard
			panel={{
				title: "Mari Mulai Bersama!",
				description: "Bergabung bersama untuk memulai sukses",
				highlights: HIGHLIGHTS,
			}}
			mobileTitle={{ lead: "Mari", rest: "Mulai Bersama!" }}
			mobileDescription="Bergabung bersama untuk memulai sukses"
			title="Buat Akun Baru"
			description="Isi data berikut untuk mulai belajar"
		>
			<GoogleAuthOption
				placement="desktop"
				label="Daftar dengan Google"
				dividerLabel="atau daftar dengan email"
				onError={setError}
			/>

			<form
				onChange={() => setError(null)}
				action={() => {
					form.handleSubmit();
				}}
				className="mt-6 space-y-4"
			>
				<form.Field name="name">
					{(field) => (
						<AuthFormField
							name={field.name}
							label="Nama"
							size="lg"
							placeholder="Nama lengkap"
							autoComplete="name"
							value={field.state.value}
							onBlur={field.handleBlur}
							onValueChange={field.handleChange}
							errors={field.state.meta.errors}
						/>
					)}
				</form.Field>

				<form.Field name="email">
					{(field) => (
						<AuthEmailField
							name={field.name}
							value={field.state.value}
							onValueChange={field.handleChange}
							onBlur={field.handleBlur}
							errors={field.state.meta.errors}
						/>
					)}
				</form.Field>

				<form.Field name="password">
					{(field) => (
						<PasswordField
							name={field.name}
							label="Password"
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
					name="confirm_password"
					validators={{
						onChangeListenTo: ["password"],
						onChange: ({ value, fieldApi }) =>
							value && value !== fieldApi.form.getFieldValue("password") ? PASSWORD_MISMATCH_MESSAGE : undefined,
					}}
				>
					{(field) => (
						<PasswordField
							name={field.name}
							label="Konfirmasi Password"
							placeholder="Ulangi password"
							autoComplete="new-password"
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
							isPending={state.isSubmitting || submitted}
							type="submit"
							variant="auth"
							className="w-full"
							disabled={!state.canSubmit || state.isSubmitting}
						>
							Daftar
						</Button>
					)}
				</form.Subscribe>
			</form>

			<GoogleAuthOption placement="mobile" label="Daftar dengan Google" dividerLabel="ATAU" onError={setError} />

			{error && (
				<Alert variant="destructive" className="mt-4">
					<WarningCircleIcon />
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			<AuthAlternateLink prompt="Sudah punya akun?" to="/login" label="Masuk Sekarang" />
		</AuthCard>
	);
}
