import { ArrowLeftIcon, CaretLeftIcon, CheckIcon, MailboxIcon } from "@phosphor-icons/react";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { type } from "arktype";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";

const resetPasswordSearchSchema = type({
	email: "string.email?",
});

const HIGHLIGHTS = ["Masukkan email terdaftar", "Cek link reset di emailmu", "Buat password baru"];

export const Route = createFileRoute("/_auth/forgot-password")({
	head: () => ({
		meta: createMeta({
			title: "Lupa Password",
			description: "Lupa password akun bimbelbeta? Reset password kamu melalui email yang terdaftar.",
		}),
	}),
	component: RouteComponent,
	validateSearch: resetPasswordSearchSchema,
});

function RouteComponent() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/_auth/forgot-password" });
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const form = useForm({
		defaultValues: {
			email: search.email || "",
		},
		onSubmit: async ({ value }) => {
			setIsSubmitting(true);
			const { error } = await authClient.requestPasswordReset({
				email: value.email.trim(),
				redirectTo: `${window.location.origin}/reset-password`,
			});

			if (error) {
				toast.error(error.message || "Terjadi kesalahan. Silakan coba lagi.");
			} else {
				setHasSubmitted(true);
			}
			setIsSubmitting(false);
		},
		validators: {
			onSubmit: type({
				email: type("string.email").configure({
					message: "Email tidak valid",
				}),
			}),
		},
	});

	return (
		<main className="from-primary-300 to-primary-600 relative isolate flex min-h-screen w-full flex-col items-center justify-end bg-gradient-to-r pt-5 md:justify-center md:bg-none md:px-8 md:py-12">
			<div className="mb-auto w-full px-4 md:mb-6 md:max-w-5xl md:px-0">
				<Link
					to="/login"
					aria-label="Kembali"
					className="inline-flex size-10 items-center justify-center rounded-full bg-white/25 text-white transition-colors hover:bg-white/35 md:hidden"
				>
					<CaretLeftIcon weight="bold" className="size-5" />
				</Link>
				<Button asChild variant="outline-primary" className="hidden md:inline-flex">
					<Link to="/login">
						<ArrowLeftIcon className="h-5 w-5" />
						Kembali
					</Link>
				</Button>
			</div>

			<div className="relative mt-28 w-full md:mt-0 md:max-w-5xl">
				<div className="pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-full scale-160 md:hidden">
					<Image src="/images/tos.png" alt="Study Avatar" width={180} height={180} />
				</div>

				<Card variant="auth" className="relative z-10 w-full overflow-hidden">
					<div className="grid flex-1 md:grid-cols-12">
						<div className="from-primary-300 to-primary-600 hidden flex-col justify-between bg-gradient-to-b p-10 pb-0 text-white md:col-span-5 md:flex">
							<div>
								<p className="text-lg font-bold tracking-tight">BimbelBeta</p>
								<h2 className="mt-8 text-3xl leading-tight font-bold">Tenang, Kami Bantu!</h2>
								<p className="text-primary-100 mt-3 text-sm">Pulihkan akunmu dalam beberapa langkah</p>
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
									<span className="text-neutral-1000">Lupa</span> Password?
								</Typography>
								<Typography className="md:hidden">Masukkan email terdaftar untuk menerima link reset.</Typography>
								<h1 className="text-secondary-1000 hidden text-2xl font-bold md:block">Lupa Password</h1>
								<p className="hidden text-sm text-neutral-700 md:block">
									Masukkan email terdaftar, kami kirim link untuk reset password.
								</p>
							</div>

							{hasSubmitted ? (
								<div className="mt-6 space-y-6">
									<Alert>
										<MailboxIcon className="text-primary h-5 w-5" weight="fill" />
										<AlertTitle>Email Terkirim!</AlertTitle>
										<AlertDescription>Email terkirim. Cek emailmu untuk reset password</AlertDescription>
									</Alert>

									<Button onClick={() => navigate({ to: "/login" })} variant="auth" className="w-full">
										Kembali ke Halaman Masuk
									</Button>
								</div>
							) : (
								<form
									onSubmit={(e) => {
										e.preventDefault();
										e.stopPropagation();
										form.handleSubmit();
									}}
									className="mt-6 space-y-4"
								>
									<form.Field name="email">
										{(field) => (
											<div className="space-y-2">
												<Label htmlFor={field.name}>Email</Label>
												<Input
													id={field.name}
													name={field.name}
													type="email"
													size="lg"
													value={field.state.value}
													onBlur={field.handleBlur}
													onChange={(e) => field.handleChange(e.target.value)}
													placeholder="nama@email.com"
													autoComplete="email"
												/>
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
												isPending={state.isSubmitting || isSubmitting}
												type="submit"
												variant="auth"
												className="w-full"
												disabled={!state.canSubmit || state.isSubmitting || isSubmitting}
											>
												Kirim
											</Button>
										)}
									</form.Subscribe>
								</form>
							)}

							{!hasSubmitted && (
								<Typography className="mt-6 text-center">
									Ingat password?{" "}
									<Link to="/login" className="text-primary font-bold hover:underline">
										Masuk Sekarang
									</Link>
								</Typography>
							)}
						</div>
					</div>
				</Card>
			</div>
		</main>
	);
}
