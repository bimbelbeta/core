import { ROLES } from "@bimbelbeta/contract/common/roles";
import {
	ArrowLeftIcon,
	CaretLeftIcon,
	CheckIcon,
	EyeIcon,
	EyeSlashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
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

export const Route = createFileRoute("/_auth/login")({
	head: () => ({
		meta: createMeta({
			title: "Masuk",
			description: "Masuk ke akun bimbelbeta untuk memulai persiapan SNBT/UTBK kamu.",
		}),
	}),
	component: RouteComponent,
});

type AuthError = { status?: number; message?: string; statusText?: string };

const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;

const HIGHLIGHTS = [
	"Lanjutkan tryout yang tertunda",
	"Pantau ranking & hasil tryout",
	"Cek passing grade kampus impian",
];

const normalizeIdentifier = (raw: string) => {
	const cleaned = raw.normalize("NFKC").replace(ZERO_WIDTH, "").trim();
	return cleaned.includes("@") ? cleaned.toLowerCase() : cleaned;
};

const getAuthErrorMessage = (err: AuthError) => {
	if (err.status === 400 || err.status === 401) return "Username/email atau password salah.";
	if (err.status === 429) return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
	if (!err.status || err.status >= 500) return "Koneksi bermasalah. Periksa jaringan kamu lalu coba lagi.";
	return "Terjadi kesalahan. Silakan coba lagi.";
};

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
			<SignInForm />
		</main>
	);
}

function SignInForm() {
	const navigate = useNavigate({
		from: "/",
	});
	const queryClient = useQueryClient();
	const [error, setError] = useState<string | null>(null);
	const [submitted, setSubmitted] = useState(false);
	const [showPassword, setShowPassword] = useState(false);

	const navigateAfterSignIn = (role: string | undefined) => {
		if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) {
			navigate({ to: "/admin/dashboard" });
		} else {
			navigate({ to: "/dashboard" });
		}
	};

	const form = useForm({
		defaultValues: {
			identifier: "",
			password: "",
		},
		onSubmit: async ({ value }) => {
			setError(null);
			setSubmitted(true);
			queryClient.removeQueries();
			const identifier = normalizeIdentifier(value.identifier);

			const callbacks = {
				onSuccess: (ctx: { data?: { user?: { role?: string } } }) => navigateAfterSignIn(ctx.data?.user?.role),
				onError: (ctx: { error: AuthError }) => {
					setSubmitted(false);
					setError(getAuthErrorMessage(ctx.error));
				},
			};

			try {
				if (identifier.includes("@")) {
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
				setSubmitted(false);
				setError("Terjadi kesalahan saat login. Silakan coba lagi.");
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
		<div className="relative mt-28 w-full md:mt-0 md:max-w-5xl">
			<div className="pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-full scale-160 md:hidden">
				<Image src="/images/tos.png" alt="Study Avatar" width={180} height={180} />
			</div>

			<Card variant="auth" className="relative z-10 w-full overflow-hidden">
				<div className="grid flex-1 md:grid-cols-12">
					<div className="from-primary-300 to-primary-600 hidden flex-col justify-between bg-gradient-to-b p-10 pb-0 text-white md:col-span-5 md:flex">
						<div>
							<p className="text-lg font-bold tracking-tight">BimbelBeta</p>
							<h2 className="mt-8 text-3xl leading-tight font-bold">Senang Bertemu Lagi!</h2>
							<p className="text-primary-100 mt-3 text-sm">Lanjutkan belajarmu dan kejar target UTBK</p>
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
								<span className="text-neutral-1000">Selamat Datang</span> Kembali
							</Typography>
							<Typography className="md:hidden">Masuk kembali untuk memulai belajar lagi!</Typography>
							<h1 className="text-secondary-1000 hidden text-2xl font-bold md:block">Masuk</h1>
							<p className="hidden text-sm text-neutral-700 md:block">Masukkan email dan password untuk melanjutkan</p>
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
								Masuk dengan Google
							</Button>

							<div className="flex items-center gap-4 pt-5">
								<Separator className="flex-1" />
								<span className="shrink-0 text-xs text-neutral-700">atau masuk dengan email</span>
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
							<form.Field name="identifier">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Email</Label>
										<Input
											id={field.name}
											name={field.name}
											type="text"
											size="lg"
											placeholder="nama@email.com"
											autoComplete="username"
											autoCapitalize="none"
											autoCorrect="off"
											spellCheck={false}
											value={field.state.value}
											onBlur={() => {
												field.handleChange(normalizeIdentifier(field.state.value));
												field.handleBlur();
											}}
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

							<div>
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
													autoComplete="current-password"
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
								<div className="mt-2 flex justify-end">
									<Link to="/forgot-password" className="text-primary text-xs font-medium hover:underline">
										Lupa Password?
									</Link>
								</div>
							</div>

							<form.Subscribe>
								{(state) => (
									<Button
										isPending={state.isSubmitting || submitted}
										type="submit"
										variant="auth"
										className="w-full"
										disabled={!state.canSubmit || state.isSubmitting}
									>
										Masuk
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
								onClick={() => {
									authClient.signIn.social({
										provider: "google",
										callbackURL: `${window.location.origin}/dashboard`,
									});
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
								Masuk dengan Google
							</Button>
						</div>

						{error && (
							<Alert variant="destructive" className="mt-4">
								<WarningCircleIcon />
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}

						<Typography className="mt-6 text-center">
							Belum punya akun?{" "}
							<Link to="/register" className="text-primary font-bold">
								Daftar Sekarang
							</Link>
						</Typography>
					</div>
				</div>
			</Card>
		</div>
	);
}
