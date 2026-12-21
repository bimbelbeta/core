import { SignOutIcon } from "@phosphor-icons/react";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { useLogout } from "@/hooks/use-logout";
import { Button } from "../ui/button";

interface LogoutDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function LogoutDialog({ open, onOpenChange }: LogoutDialogProps) {
	const { logout, pending } = useLogout();

	const handleLogout = async () => {
		try {
			await logout();
		} catch {
			toast.error("Gagal keluar dari akun. Periksa koneksi internet dan coba lagi.");
		}
	};

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Keluar dari akun?</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>Kamu perlu masuk kembali untuk mengakses kelas dan tryout.</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel>Batal</AlertDialogCancel>
					<Button isPending={pending} icon={<SignOutIcon weight="bold" />} onClick={handleLogout} variant="destructive">
						Keluar
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
