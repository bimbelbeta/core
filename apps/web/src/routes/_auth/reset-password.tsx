import { ArrowLeftIcon, CheckIcon, EyeIcon, EyeSlashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { type } from "arktype";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";

const searchSchema = type({
	"token?": "string",
});

const HIGHLIGHTS = [
	"Masukkan email terdaftar",
	"Cek link reset di emailmu",
	"Buat password baru",
];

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
		<main className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 pt-5 pb-12 md:px-8">
			<div className="mb-6 w-full max-w-md md:max-w-5xl">
				<Button asChild variant="outline-primary">
					<Link to="/login">
						<ArrowLeftIcon className="h-5 w-5" />
						Kembali
					</Link>
				</Button>
			</div>
			{token ? <ResetPasswordForm token={token} /> : <InvalidResetLink />}
		</main>
	);
}

function InvalidResetLink() {
	return (
		<div className="relative mt-20 w-full max-w-md md:mt-0 md:max-w-5xl">
			<div className="absolute left-1/2 z-50 -translate-x-1/2 -translate-y-full md:hidden">
				<Image src="/images/tos.png" alt="Study Avatar" width={180} height={180} />
			</div>

			<Card variant="flush" className="relative z-10 w-full overflow-hidden">
				<div className="grid md:grid-cols-12">
					<div className="hidden flex-col justify-between bg-gradient-to-b from-primary-300 to-primary-600 p-10 pb-0 text-white md:col-span-5 md:flex">
						<div>
							<p className="text-lg font-bold tracking-tight">BimbelBeta</p>
							<h2 className="mt-8 text-3xl leading-tight font-bold">
								Tenang, Kami Bantu!
							</h2>
							<p className="mt-3 text-sm text-primary-100">
								Pulihkan akunmu dalam beberapa langkah
							</p>
							<ul className="mt-8 space-y-4 text-sm">
								{HIGHLIGHTS.map((item) => (
									<li key={item} className="flex items-center gap-3">
										<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
											<CheckIcon weight="bold" className="size-3" />
										</span>
										<span>{item}</span>
									</li>
								))}
							</ul>
						</div>
						<div className="mt-8 flex w-full justify-center">
							<Image
								src="/images/tos.png"
								alt="Study Avatar"
								layout="fullWidth"
								className="block h-auto w-full translate-y-6 scale-125 object-cover object-bottom"
							/>
						</div>
					</div>

					<div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7 md:px-10 md:py-12">
						<div className="flex flex-col items-center gap-1.5 text-center md:items-start md:text-left">
							<Typography tone="primary" variant="display" className="md:hidden">
								<span className="font-bold">Reset </span>
								Password
							</Typography>
							<h1 className="hidden text-2xl font-bold text-secondary-1000 md:block">
								Reset Password
							</h1>
							<p className="text-sm text-neutral-700">
								Buat password baru untuk akunmu.
							</p>
						</div>

						<div className="mt-6 space-y-6">
							<Alert variant="destructive">
								<WarningCircleIcon className="h-5 w-5" weight="fill" />
								<AlertTitle>Link Tidak Valid</AlertTitle>
								<AlertDescription>
									Link reset password tidak valid atau sudah kedaluwarsa.
								</AlertDescription>
							</Alert>

							<Button asChild variant="auth" className="w-full">
								<Link to="/forgot-password">Minta Link Baru</Link>
							</Button>
						</div>

						<Typography className="mt-6 text-center">
							Ingat password?{" "}
							<Link to="/login" className="text-primary font-bold">
								Masuk Sekarang
							</Link>
						</Typography>
					</div>
				</div>
			</Card>
		</div>
	);
}

function ResetPasswordForm({ token }: { token: string }) {
	const navigate = useNavigate();
	const [showNewPassword, setShowNewPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
				newPassword: type("string >= 8").configure({
					message: "Password baru harus memiliki minimal 8 karakter",
				}),
				confirmPassword: type("string >= 8").configure({
					message: "Konfirmasi password harus memiliki minimal 8 karakter",
				}),
			}),
		},
	});

	return (
		<div className="relative mt-20 w-full max-w-md md:mt-0 md:max-w-5xl">
			<div className="absolute left-1/2 z-50 -translate-x-1/2 -translate-y-full md:hidden">
				<Image src="/images/tos.png" alt="Study Avatar" width={180} height={180} />
			</div>

			<Card variant="flush" className="relative z-10 w-full overflow-hidden">
				<div className="grid md:grid-cols-12">
					<div className="hidden flex-col justify-between bg-gradient-to-b from-primary-300 to-primary-600 p-10 pb-0 text-white md:col-span-5 md:flex">
						<div>
							<p className="text-lg font-bold tracking-tight">BimbelBeta</p>
							<h2 className="mt-8 text-3xl leading-tight font-bold">
								Pulihkan Akunmu!
							</h2>
							<p className="mt-3 text-sm text-primary-100">
								Buat password baru untuk akunmu.
							</p>
							<ul className="mt-8 space-y-4 text-sm">
								{HIGHLIGHTS.map((item) => (
									<li key={item} className="flex items-center gap-3">
										<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
											<CheckIcon weight="bold" className="size-3" />
										</span>
										<span>{item}</span>
									</li>
								))}
							</ul>
						</div>
						<div className="mt-8 flex w-full justify-center">
							<Image
								src="/images/tos.png"
								alt="Study Avatar"
								layout="fullWidth"
								className="block h-auto w-full scale-110 object-cover object-bottom"
							/>
						</div>
					</div>

					<div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7 md:px-10 md:py-12">
						<div className="flex flex-col items-center gap-1.5 text-center md:items-start md:text-left">
							<Typography tone="primary" variant="display" className="md:hidden">
								<span className="font-bold">Reset </span>
								Password
							</Typography>
							<Typography className="md:hidden">
								Masukkan password baru kamu
							</Typography>
							<h1 className="hidden text-2xl font-bold text-secondary-1000 md:block">
								Reset Password
							</h1>
							<p className="hidden text-sm text-neutral-700 md:block">
								Masukkan password baru untuk akun kamu
							</p>
						</div>

						<form
							onSubmit={(e) => {
								e.preventDefault();
								e.stopPropagation();
								form.handleSubmit();
							}}
							className="mt-6 space-y-4"
						>
							<form.Field name="newPassword">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Password Baru</Label>
										<InputGroup size="lg">
											<InputGroupInput
												id={field.name}
												name={field.name}
												type={showNewPassword ? "text" : "password"}
												placeholder="Minimal 8 karakter"
												autoComplete="new-password"
												autoCapitalize="none"
												autoCorrect="off"
												spellCheck={false}
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) => field.handleChange(e.target.value)}
											/>
											<InputGroupAddon align="inline-end">
												<InputGroupButton
													size="icon-xs"
													onMouseDown={(e) => e.preventDefault()}
													onClick={() => setShowNewPassword((prev) => !prev)}
													aria-pressed={showNewPassword}
													aria-label={
														showNewPassword
															? "Sembunyikan password baru"
															: "Tampilkan password baru"
													}
												>
													{showNewPassword ? (
														<EyeSlashIcon className="text-secondary-700" />
													) : (
														<EyeIcon className="text-secondary-700" />
													)}
												</InputGroupButton>
											</InputGroupAddon>
										</InputGroup>
										{field.state.meta.errors.map((err) => (
											<Typography key={err?.message} variant="caption" tone="destructive">
												{err?.message}
											</Typography>
										))}
									</div>
								)}
							</form.Field>

							<form.Field name="confirmPassword">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Ulangi Password Baru</Label>
										<InputGroup size="lg">
											<InputGroupInput
												id={field.name}
												name={field.name}
												type={showConfirmPassword ? "text" : "password"}
												placeholder="Ulangi password baru"
												autoComplete="new-password"
												autoCapitalize="none"
												autoCorrect="off"
												spellCheck={false}
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) => field.handleChange(e.target.value)}
											/>
											<InputGroupAddon align="inline-end">
												<InputGroupButton
													size="icon-xs"
													onMouseDown={(e) => e.preventDefault()}
													onClick={() => setShowConfirmPassword((prev) => !prev)}
													aria-pressed={showConfirmPassword}
													aria-label={
														showConfirmPassword
															? "Sembunyikan konfirmasi password"
															: "Tampilkan konfirmasi password"
													}
												>
													{showConfirmPassword ? (
														<EyeSlashIcon className="text-secondary-700" />
													) : (
														<EyeIcon className="text-secondary-700" />
													)}
												</InputGroupButton>
											</InputGroupAddon>
										</InputGroup>
										{field.state.meta.errors.map((err) => (
											<Typography key={err?.message} variant="caption" tone="destructive">
												{err?.message}
											</Typography>
										))}
									</div>
								)}
							</form.Field>

							<form.Subscribe>
								{(state) => (
									<Button
										isPending={state.isSubmitting}
										type="submit"
										variant="auth"
										className="w-full"
										disabled={!state.canSubmit || state.isSubmitting}
									>
										Simpan
									</Button>
								)}
							</form.Subscribe>
						</form>

						<Typography className="mt-6 text-center">
							Sudah punya akun?{" "}
							<Link to="/login" className="text-primary font-bold">
								Masuk Sekarang
							</Link>
						</Typography>
					</div>
				</div>
			</Card>
		</div>
	);
}