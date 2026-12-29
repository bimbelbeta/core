import { CompassIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";

export default function NotFound() {
	return (
		<Container className="flex h-dvh items-center justify-center">
			<div className="flex flex-col items-center text-center">
				<CompassIcon size={120} weight="duotone" aria-hidden className="text-primary shrink-0" />
				<Typography variant="page" className="mt-4">
					Halaman tidak ditemukan
				</Typography>
				<Typography variant="body" tone="muted" className="mt-2 max-w-md">
					Ups! Sepertinya halaman yang kamu cari sudah pindah atau tidak ada.
				</Typography>
				<Button className="mt-8" render={<Link to="/" />}>
					Kembali ke beranda
				</Button>
			</div>
		</Container>
	);
}
