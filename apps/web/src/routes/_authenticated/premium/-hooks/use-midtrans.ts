import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "@/components/ui/toast";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";

type MidtransSnap = {
	pay: (
		token: string,
		callbacks: {
			onSuccess: () => void;
			onPending: () => void;
			onError: () => void;
			onClose: () => void;
		},
	) => void;
};

declare global {
	interface Window {
		// Loaded by the Snap script tag this hook injects.
		snap?: MidtransSnap;
	}
}

export function useMidtrans() {
	const queryClient = useQueryClient();
	const router = useRouter();
	const transactionMutation = useMutation(orpc.transaction.subscribe.mutationOptions());

	useEffect(() => {
		if (!FEATURE_FLAGS.payments) return;

		const midtransScriptUrl = import.meta.env.PROD
			? "https://app.midtrans.com/snap/snap.js"
			: "https://app.sandbox.midtrans.com/snap/snap.js";
		const scriptTag = document.createElement("script");
		scriptTag.src = midtransScriptUrl;
		const midtransClientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY ?? "";
		scriptTag.setAttribute("data-client-key", midtransClientKey);
		document.body.append(scriptTag);
		return () => {
			document.body.removeChild(scriptTag);
		};
	}, []);

	const handlePurchase = async (slug: string) => {
		if (!FEATURE_FLAGS.payments) {
			toast.info("Pembayaran belum tersedia. Segera hadir.");
			return;
		}

		try {
			const data = await transactionMutation.mutateAsync({ slug });
			if (data.token) {
				const snap = window.snap;
				if (!snap?.pay) {
					toast.error("Layanan pembayaran belum siap. Muat ulang halaman dan coba lagi.");
					return;
				}
				snap.pay(data.token, {
					onSuccess: () => {
						toast.success("Pembayaran berhasil!");
						void queryClient.invalidateQueries({ queryKey: orpc.transaction.status.key() });
						void refreshSession(queryClient).then(() => router.invalidate());
					},
					onPending: () => {
						toast.info("Menunggu pembayaran...");
					},
					onError: () => {
						toast.error("Pembayaran gagal. Silakan coba lagi.");
					},
					onClose: () => {
						toast.warning("Pembayaran dibatalkan.");
					},
				});
			} else {
				window.location.assign(data.redirectUrl);
			}
		} catch (error) {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Terjadi kesalahan. Silakan coba lagi.");
			}
		}
	};

	return {
		handlePurchase,
		isPending: FEATURE_FLAGS.payments ? transactionMutation.isPending : false,
	};
}
