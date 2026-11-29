import { CompassIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Typography } from "@/components/ui/typography";

export default function NotFound() {
	return (
		<Container className="flex h-screen items-center justify-center">
			<div className="flex flex-col items-center text-center">
				<CompassIcon size={120} weight="duotone" className="text-primary" />
				<Typography variant="display" className="text-neutral-1000 mt-4">
					Halaman Tidak Ditemukan
				</Typography>
				<Typography variant="body" tone="muted" className="mt-2">
					Ups! Sepertinya halaman yang kamu cari sudah pindah atau tidak ada.
				</Typography>
				<Button className="mt-8" asChild>
					<Link to="/">Kembali ke Beranda</Link>
				</Button>
			</div>
		</Container>
	);
}
