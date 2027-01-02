import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/error-message";
import { parseOptionalEmail } from "@/lib/search-params";
import { createMeta } from "@/lib/seo-utils";
import { AuthEmailField } from "./-components/auth-form-field";
import { AuthAlternateLink, AuthCard, AuthShell } from "./-components/auth-shell";

const HIGHLIGHTS = ["Masukkan email terdaftar", "Cek link reset di emailmu", "Buat password baru"];

export const Route = createFileRoute("/_auth/forgot-password")({
	validateSearch: (search: Record<string, unknown>): { email?: string } => ({
		email: parseOptionalEmail(search.email),
	}),
	head: () => ({
		meta: createMeta({
			title: "Lupa password",
			description: "Lupa password akun Bimbel Beta? Atur ulang password kamu melalui email yang terdaftar.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const search = useSearch({ from: "/_auth/forgot-password" });
	const [status, setStatus] = useState<{ kind: "sent" } | { kind: "error"; message: string } | null>(null);

	const form = useForm({
		defaultValues: {
			email: search.email || "",
		},
		onSubmit: async ({ value }) => {
			const { error } = await authClient.requestPasswordReset({
				email: value.email.trim(),
				redirectTo: `${window.location.origin}/reset-password`,
			});

			if (error) {
				setStatus({
					kind: "error",
					message: getAuthErrorMessage(error),
				});
				return;
			}
			setStatus({ kind: "sent" });
		},
		validators: {
			onSubmit: type({
				email: type("string.trim").to(
					type("string.email").configure({
						message: "Masukkan alamat email lengkap, misalnya nama@email.com.",
					}),
				),
			}),
		},
	});

	return (
		<AuthShell backTo="/login">
			<AuthCard
				panel={{
					title: "Pulihkan akunmu",
					description: "Atur ulang password dalam beberapa langkah.",
					highlights: HIGHLIGHTS,
				}}
				mobileTitle={{ lead: "Lupa", rest: "password?" }}
				mobileDescription="Masukkan email terdaftar untuk menerima link reset."
				title="Lupa password?"
				description="Masukkan email terdaftar. Kami akan mengirim link untuk reset password."
			>
				<form
					onChange={() => setStatus(null)}
					action={() => {
						void form.handleSubmit();
					}}
					className="mt-6 space-y-4"
				>
					<form.Field name="email">
						{(field) => (
							<AuthEmailField
								name={field.name}
								enterKeyHint="send"
								value={field.state.value}
								onValueChange={field.handleChange}
								onBlur={field.handleBlur}
								errors={field.state.meta.errors}
							/>
						)}
					</form.Field>

					<form.Subscribe>
						{(state) => (
							<Button
								isPending={state.isSubmitting}
								type="submit"
								className="w-full"
								disabled={!state.canSubmit || state.isSubmitting}
							>
								{status?.kind === "sent" ? "Kirim ulang link" : "Kirim link reset"}
							</Button>
						)}
					</form.Subscribe>
				</form>

				{status && (
					<Alert variant={status.kind === "sent" ? "info" : "destructive"} className="mt-4">
						<EnvelopeSimpleIcon />
						<AlertDescription>
							{status.kind === "sent" ? "Email terkirim. Cek emailmu untuk reset password" : status.message}
						</AlertDescription>
					</Alert>
				)}

				<AuthAlternateLink prompt="Ingat password kamu?" to="/login" label="Masuk sekarang" />
			</AuthCard>
		</AuthShell>
	);
}
