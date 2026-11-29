import { WarningCircleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { type } from "arktype";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";

const searchSchema = type({
	"token?": "string",
});

export const Route = createFileRoute("/_auth/reset-password")({
	head: () => ({
		meta: createMeta({
			title: "Reset Password",
			description: "Atur ulang password akun bimbelbeta kamu.",
		}),
	}),
	component: RouteComponent,
	validateSearch: searchSchema,
});

function RouteComponent() {
	const { token } = Route.useSearch();

	return (
		<main className="relative flex min-h-screen w-full flex-col items-center px-4 pt-40 pb-12">
			{token ? <ResetPasswordForm token={token} /> : <InvalidResetLink />}
		</main>
	);
}

function InvalidResetLink() {
	return (
		<div className="relative w-full max-w-md">
			<div className="absolute left-1/2 z-50 -translate-x-1/2 -translate-y-full">
				<Image src="/images/main-card-kelas.webp" alt="Study Avatar" width={200} height={200} />
			</div>
			<Card variant="unpadded" className="border-primary/50 relative z-10 w-full rounded-sm p-8 shadow-lg">
				<div className="flex flex-col items-center gap-2 text-center">
					<Typography variant="display" className="text-primary">
						<span className="font-bold">Reset </span>
						Password
					</Typography>
				</div>

				<div className="mt-8 space-y-6">
					<Alert variant="destructive">
						<WarningCircleIcon className="h-5 w-5" weight="fill" />
						<AlertTitle className="font-bold">Link Tidak Valid</AlertTitle>
						<AlertDescription>Link reset password tidak valid atau sudah kedaluwarsa.</AlertDescription>
					</Alert>

					<Button asChild className="w-full">
						<Link to="/forgot-password">Minta Link Baru</Link>
					</Button>
				</div>
			</Card>
		</div>
	);
}

function ResetPasswordForm({ token }: { token: string }) {
	const navigate = useNavigate();

	const form = useForm({
		defaultValues: {
			newPassword: "",
			confirmPassword: "",
		},
		onSubmit: async ({ value }) => {
			if (value.newPassword !== value.confirmPassword) {
				toast.error("Password tidak sama");
				return;
			}
			await authClient.resetPassword(
				{
					newPassword: value.newPassword,
					token,
				},
				{
					onSuccess: () => {
						toast.success("Password berhasil diubah");
						navigate({ to: "/login" });
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: type({
				newPassword: "string >= 8",
				confirmPassword: "string >= 8",
			}),
		},
	});

	return (
		<div className="relative w-full max-w-md">
			<div className="absolute left-1/2 z-50 -translate-x-1/2 -translate-y-full">
				<Image src="/images/main-card-kelas.webp" alt="Study Avatar" width={200} height={200} />
			</div>
			<Card variant="unpadded" className="border-primary/50 relative z-10 w-full rounded-sm p-8 shadow-lg">
				<div className="flex flex-col items-center gap-2 text-center">
					{" "}
					<Typography variant="display" className="text-primary">
						<span className="font-bold">Reset </span>
						Password
					</Typography>
					<Typography>Masukkan password baru anda</Typography>
				</div>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						e.stopPropagation();
						form.handleSubmit();
					}}
					className="mt-8 space-y-4"
				>
					<div>
						<form.Field name="newPassword">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>Password Baru</Label>
									<Input
										id={field.name}
										name={field.name}
										type="password"
										autoFocus
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
									/>
									{field.state.meta.errors.map((error) => (
										<Typography key={error?.message} variant="caption" tone="destructive">
											{error?.message}
										</Typography>
									))}
								</div>
							)}
						</form.Field>
					</div>

					<div>
						<form.Field name="confirmPassword">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>Konfirmasi Password</Label>
									<Input
										id={field.name}
										name={field.name}
										type="password"
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
									/>
									{field.state.meta.errors.map((error) => (
										<Typography key={error?.message} variant="caption" tone="destructive">
											{error?.message}
										</Typography>
									))}
								</div>
							)}
						</form.Field>
					</div>

					<form.Subscribe>
						{(state) => (
							<Button
								isPending={state.isSubmitting}
								type="submit"
								className="w-full"
								disabled={!state.canSubmit || state.isSubmitting}
							>
								{"Ubah Password"}
							</Button>
						)}
					</form.Subscribe>
				</form>
			</Card>

			<Typography className="mt-4 text-center">
				Sudah punya akun?{" "}
				<Link to="/login" className="text-primary font-bold">
					Masuk
				</Link>
			</Typography>
		</div>
	);
}
