import { SignOutIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { createElement } from "react";
import { confirm } from "@/components/ui/confirm";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";

/** Returns `confirmLogout` to prompt and sign out of the current session. */
export function useLogout() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const confirmLogout = () =>
		confirm({
			title: "Keluar dari akun?",
			description: "Kamu perlu masuk kembali untuk mengakses kelas dan tryout.",
			confirmLabel: "Keluar",
			variant: "destructive",
			icon: createElement(SignOutIcon, { weight: "bold" }),
			action: async () => {
				try {
					const { error } = await authClient.signOut();
					if (error) throw new Error("Sign out failed", { cause: error });
					queryClient.removeQueries();
					await navigate({ to: "/" });
				} catch (error) {
					toast.error("Gagal keluar dari akun. Periksa koneksi internet dan coba lagi.");
					throw error;
				}
			},
		});

	return { confirmLogout };
}
