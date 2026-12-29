import { WarningOctagonIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";
import { reportError } from "@/lib/report-error";

export default function ErrorComponent({ error }: { error: unknown }) {
	const message = error instanceof Error ? error.message : String(error);

	useEffect(() => {
		// eslint-disable-next-line no-console -- the error boundary leaves a trace for debugging
		console.error(error);
		reportError(error, { source: "boundary" });
	}, [error]);

	return (
		<Container className="flex h-dvh items-center justify-center">
			<div className="flex flex-col items-center text-center">
				<div className="bg-destructive/10 rounded-full p-4">
					<WarningOctagonIcon className="text-destructive size-12" weight="fill" />
				</div>
				<Typography variant="page" className="mt-4">
					Halaman gagal dimuat
				</Typography>
				<Typography variant="body" tone="muted" className="mt-2 max-w-md">
					Coba muat ulang halaman ini. Jika masalah masih terjadi, hubungi tim bantuan.
				</Typography>
				{import.meta.env.DEV ? (
					<pre className="mt-4 line-clamp-6 w-full max-w-xl overflow-auto rounded-lg bg-neutral-100 p-4 text-left text-xs break-words whitespace-pre-wrap">
						{message}
					</pre>
				) : null}
				<div className="mt-8 flex flex-wrap justify-center gap-4">
					<Button
						variant="outline"
						onClick={() => {
							window.location.reload();
						}}
					>
						Muat ulang
					</Button>
					<Button
						onClick={() => {
							window.location.href = "/";
						}}
					>
						Kembali ke beranda
					</Button>
				</div>
			</div>
		</Container>
	);
}
