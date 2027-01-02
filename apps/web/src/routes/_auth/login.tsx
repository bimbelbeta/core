import { ROLES } from "@bimbelbeta/contract/common/constants";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { parseOptionalString } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { AuthFormField } from "./-components/auth-form-field";
import { AuthAlternateLink, AuthCard, AuthShell } from "./-components/auth-shell";
import { GoogleAuthOption } from "./-components/google-auth-option";
import { PasswordField } from "./-components/password-field";

export const Route = createFileRoute("/_auth/login")({
	validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
		redirect: parseOptionalString(search.redirect),
	}),
	head: () => ({
		meta: createMeta({
			title: "Masuk",
			description: "Masuk ke akun Bimbel Beta untuk memulai persiapan SNBT/UTBK kamu.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

type AuthError = { status?: number; message?: string; statusText?: string };

const ZERO_WIDTH = /[​-‍⁠﻿]/g;

const HIGHLIGHTS = [
	"Lanjutkan tryout yang tertunda",
	"Pantau ranking & hasil tryout",
	"Cek passing grade kampus impian",
];

const normalizeIdentifier = (raw: string) => {
	const cleaned = raw.normalize("NFKC").replaceAll(ZERO_WIDTH, "").trim();
	return cleaned.includes("@") ? cleaned.toLowerCase() : cleaned;
};

const getAuthErrorMessage = (loginError: AuthError, viaEmail: boolean) => {
	if (viaEmail && (loginError.status === 400 || loginError.status === 401)) return "Email atau password salah.";
	if (loginError.status === 400 || loginError.status === 401 || loginError.status === 422) {
		return "Username atau password salah. Coba masuk dengan email.";
	}
	if (loginError.status === 429) return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
	if (!loginError.status || loginError.status >= 500) {
		return "Koneksi bermasalah. Periksa jaringan kamu lalu coba lagi.";
	}
	return "Terjadi kesalahan. Coba lagi.";
};

function RouteComponent() {
	return (
		<AuthShell backTo="/">
			<SignInForm />
		</AuthShell>
	);
}

function getSafeRedirect(redirect: string | undefined) {
	if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//")) return undefined;
	return redirect;
}

function SignInForm() {
	const { redirect } = Route.useSearch();
	const safeRedirect = getSafeRedirect(redirect);
	const navigate = useNavigate({
		from: "/",
	});
	const queryClient = useQueryClient();
	const [error, setError] = useState<string | null>(null);
	const [hasSubmitted, setHasSubmitted] = useState(false);

	const navigateAfterSignIn = (role: string | undefined) => {
		if (safeRedirect) {
			void navigate({ href: safeRedirect });
		} else if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) {
			void navigate({ to: "/admin/dashboard" });
		} else {
			void navigate({ to: "/dashboard" });
		}
	};

	const form = useForm({
		defaultValues: {
			identifier: "",
			password: "",
		},
		onSubmit: async ({ value }) => {
			setError(null);
			setHasSubmitted(true);
			queryClient.removeQueries();
			const identifier = normalizeIdentifier(value.identifier);
			const viaEmail = identifier.includes("@");

			const callbacks = {
				onSuccess: (ctx: { data?: { user?: { role?: string } } }) => navigateAfterSignIn(ctx.data?.user?.role),
				onError: (ctx: { error: AuthError }) => {
					setHasSubmitted(false);
					setError(getAuthErrorMessage(ctx.error, viaEmail));
				},
			};

			try {
				if (viaEmail) {
					await authClient.signIn.email(
						{
							email: identifier,
							password: value.password,
							rememberMe: true,
						},
						callbacks,
					);
				} else {
					await authClient.signIn.username(
						{
							username: identifier,
							password: value.password,
							rememberMe: true,
						},
						callbacks,
					);
				}
			} catch {
				setHasSubmitted(false);
				setError("Terjadi kesalahan saat masuk. Coba lagi.");
			}
		},
		validators: {
			onSubmit: type({
				identifier: type("string > 0").configure({
					message: "Username atau email wajib diisi",
				}),
				password: type("string > 0").configure({
					message: "Password wajib diisi",
				}),
			}),
		},
	});

	return (
		<AuthCard
			panel={{
				title: "Senang Bertemu Lagi!",
				description: "Lanjutkan belajarmu dan kejar target UTBK",
				highlights: HIGHLIGHTS,
			}}
			mobileTitle={{ lead: "Selamat Datang", rest: "Kembali!" }}
			mobileDescription="Masuk kembali untuk memulai belajar lagi!"
			title="Masuk"
			description="Masuk untuk melanjutkan belajar"
		>
			<GoogleAuthOption
				placement="desktop"
				label="Masuk dengan Google"
				dividerLabel="atau masuk dengan email"
				onError={setError}
				redirectTo={safeRedirect}
			/>

			<form
				onChange={() => setError(null)}
				action={() => {
					void form.handleSubmit();
				}}
				className="mt-6 space-y-4"
			>
				<form.Field name="identifier">
					{(field) => (
						<AuthFormField
							name={field.name}
							label="Email atau username"
							type="text"
							size="lg"
							placeholder="nama@email.com"
							autoComplete="username"
							autoCapitalize="none"
							autoCorrect="off"
							spellCheck={false}
							enterKeyHint="next"
							value={field.state.value}
							onBlur={() => {
								field.handleChange(normalizeIdentifier(field.state.value));
								field.handleBlur();
							}}
							onValueChange={field.handleChange}
							errors={field.state.meta.errors}
						/>
					)}
				</form.Field>

				<div>
					<form.Field name="password">
						{(field) => (
							<PasswordField
								name={field.name}
								label="Password"
								placeholder="Minimal 8 karakter"
								autoComplete="current-password"
								enterKeyHint="done"
								value={field.state.value}
								onBlur={field.handleBlur}
								onValueChange={field.handleChange}
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>
					<div className="mt-2 flex justify-end">
						<Link
							to="/forgot-password"
							className="text-primary -my-1 inline-flex items-center py-2 text-xs font-medium hover:underline active:opacity-75"
						>
							Lupa password?
						</Link>
					</div>
				</div>

				<form.Subscribe>
					{(state) => (
						<Button
							isPending={state.isSubmitting || hasSubmitted}
							type="submit"
							className="w-full"
							disabled={!state.canSubmit || state.isSubmitting}
						>
							Masuk
						</Button>
					)}
				</form.Subscribe>
			</form>

			<GoogleAuthOption
				placement="mobile"
				label="Masuk dengan Google"
				dividerLabel="ATAU"
				onError={setError}
				redirectTo={safeRedirect}
			/>

			{error && (
				<Alert variant="destructive" className="mt-4">
					<WarningCircleIcon />
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}

			<AuthAlternateLink prompt="Belum punya akun?" to="/register" label="Daftar sekarang" />
		</AuthCard>
	);
}
