import {
	ArrowLeftIcon,
	CaretLeftIcon,
	CheckIcon,
	EyeIcon,
	EyeSlashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { type } from "arktype";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";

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

function translateRegisterError(msg: string): string {
	for (const [key, value] of Object.entries(REGISTER_ERROR_MAP)) {
		if (msg.includes(key)) return value;
	}
	return msg;
}

function RouteComponent() {
	return (
		<main className="from-primary-300 to-primary-600 relative isolate flex min-h-screen w-full flex-col items-center justify-end bg-gradient-to-r pt-5 md:justify-center md:bg-none md:px-8 md:py-12">
			<div className="mb-auto w-full px-4 md:mb-6 md:max-w-5xl md:px-0">
				<Link
					to="/"
					aria-label="Kembali"
					className="inline-flex size-10 items-center justify-center rounded-full bg-white/25 text-white transition-colors hover:bg-white/35 md:hidden"
				>
					<CaretLeftIcon weight="bold" className="size-5" />
				</Link>
				<Button asChild variant="outline-primary" className="hidden md:inline-flex">
					<Link to="/">
						<ArrowLeftIcon className="h-5 w-5" />
						Kembali
					</Link>
				</Button>
			</div>
			<SignUpForm />
		</main>
	);
}

function SignUpForm() {
	const navigate = useNavigate({
		from: "/",
	});
	const [error, setError] = useState<string | null>(null);
	const [submitted, setSubmitted] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
		},
		validators: {
			onSubmit: type({
				name: type("string >= 2").configure({
					message: "Nama harus memiliki minimal 2 karakter",
				}),
				email: type("string.email").configure({
					message: "Email tidak valid",
				}),
				password: type("string >= 8").configure({
					message: "Password harus memiliki minimal 8 karakter",
				}),
				confirm_password: type("string >= 8").configure({
					message: "Konfirmasi password harus memiliki minimal 8 karakter",
				}),
			}).narrow((data, ctx) => {
				if (data.password !== data.confirm_password) {
					return ctx.reject({
						expected: "password yang sama",
						actual: "berbeda",
						path: ["confirm_password"],
						message: "Password harus sama. Silakan cek ulang.",
					});
				}
				return true;
			}),
		},
	});

	return (
		<div className="relative mt-28 w-full md:mt-0 md:max-w-5xl">
			<div className="pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-full scale-160 md:hidden">
				<Image src="/images/tos.png" alt="Study Avatar" width={180} height={180} />
			</div>

			<Card variant="auth" className="relative z-10 w-full overflow-hidden">
				<div className="grid flex-1 md:grid-cols-12">
					<div className="from-primary-300 to-primary-600 hidden flex-col justify-between bg-gradient-to-b p-10 pb-0 text-white md:col-span-5 md:flex">
						<div>
							<p className="text-lg font-bold tracking-tight">BimbelBeta</p>
							<h2 className="mt-8 text-3xl leading-tight font-bold">Mari Mulai Bersama!</h2>
							<p className="text-primary-100 mt-3 text-sm">Bergabung bersama untuk memulai sukses</p>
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

					<div className="flex flex-col justify-start px-6 pt-12 pb-8 sm:px-8 md:col-span-7 md:justify-center md:p-10">
						<div className="flex flex-col items-center gap-1.5 pb-3 text-center md:items-start md:text-left">
							<Typography tone="primary" variant="display" weight="bold" className="md:hidden">
								<span className="text-neutral-1000">Mari</span> Mulai Bersama!
							</Typography>
							<Typography className="md:hidden">Bergabung bersama untuk memulai sukses</Typography>
							<h1 className="text-secondary-1000 hidden text-2xl font-bold md:block">Buat Akun Baru</h1>
							<p className="hidden text-sm text-neutral-700 md:block">Isi data berikut untuk mulai belajar</p>
						</div>

						<div className="mt-6 hidden md:block">
							<Button
								type="button"
								onClick={() => {
									setError(null);
									authClient.signIn.social(
										{
											provider: "google",
											callbackURL: `${window.location.origin}/dashboard`,
										},
										{
											onError: (ctx) => {
												setError(ctx.error.message || "Gagal terhubung ke Google.");
											},
										},
									);
								}}
								variant="outline-subtle"
								className="w-full"
							>
								<Image
									src="/google-icon.svg"
									alt="Google Logo"
									layout="fixed"
									width={20}
									height={20}
									className="h-5 w-5"
								/>
								Daftar dengan Google
							</Button>

							<div className="flex items-center gap-4 pt-5">
								<Separator className="flex-1" />
								<span className="shrink-0 text-xs text-neutral-700">atau daftar dengan email</span>
								<Separator className="flex-1" />
							</div>
						</div>

						<form
							onChange={() => setError(null)}
							onSubmit={(e) => {
								e.preventDefault();
								e.stopPropagation();
								form.handleSubmit();
							}}
							className="mt-6 space-y-4"
						>
							<form.Field name="name">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Nama</Label>
										<Input
											id={field.name}
											name={field.name}
											size="lg"
											placeholder="Nama lengkap"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
										/>
										{field.state.meta.errors.map((err) => (
											<Typography key={err?.message} variant="caption" tone="destructive">
												{err?.message}
											</Typography>
										))}
									</div>
								)}
							</form.Field>

							<form.Field name="email">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Email</Label>
										<Input
											id={field.name}
											name={field.name}
											type="email"
											size="lg"
											placeholder="nama@email.com"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
										/>
										{field.state.meta.errors.map((err) => (
											<Typography key={err?.message} variant="caption" tone="destructive">
												{err?.message}
											</Typography>
										))}
									</div>
								)}
							</form.Field>

							<form.Field name="password">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Password</Label>
										<InputGroup size="lg">
											<InputGroupInput
												id={field.name}
												name={field.name}
												type={showPassword ? "text" : "password"}
												placeholder="Minimal 8 karakter"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) => field.handleChange(e.target.value)}
											/>
											<InputGroupAddon align="inline-end">
												<InputGroupButton
													size="icon-xs"
													onMouseDown={(e) => e.preventDefault()}
													onClick={() => setShowPassword((prev) => !prev)}
													aria-pressed={showPassword}
													aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
												>
													{showPassword ? (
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

							<form.Field
								name="confirm_password"
								validators={{
									onChangeListenTo: ["password"],
									onChange: ({ value, fieldApi }) => {
										if (value && value !== fieldApi.form.getFieldValue("password")) {
											return "Password harus sama. Silakan cek ulang.";
										}
										return undefined;
									},
								}}
							>
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Re-Enter Password</Label>
										<InputGroup size="lg">
											<InputGroupInput
												id={field.name}
												name={field.name}
												type={showConfirmPassword ? "text" : "password"}
												placeholder="Ulangi password"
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
														showConfirmPassword ? "Sembunyikan konfirmasi password" : "Tampilkan konfirmasi password"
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
										{field.state.meta.errors.map((err) => {
											const errorMessage = typeof err === "string" ? err : err?.message;
											return (
												<Typography key={errorMessage} variant="caption" tone="destructive">
													{errorMessage}
												</Typography>
											);
										})}
									</div>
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

						<div className="md:hidden">
							<div className="flex items-center gap-4 py-4">
								<Separator className="flex-1" />
								<span className="text-muted-foreground shrink-0 text-xs uppercase">atau</span>
								<Separator className="flex-1" />
							</div>

							<Button
								type="button"
								onClick={() =>
									authClient.signIn.social({
										provider: "google",
										callbackURL: `${window.location.origin}/dashboard`,
									})
								}
								variant="outline-subtle"
								className="w-full"
							>
								<Image
									src="/google-icon.svg"
									alt="Google Logo"
									layout="fixed"
									width={20}
									height={20}
									className="h-5 w-5"
								/>
								Daftar dengan Google
							</Button>
						</div>

						{error && (
							<Alert variant="destructive" className="mt-4">
								<WarningCircleIcon />
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}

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
