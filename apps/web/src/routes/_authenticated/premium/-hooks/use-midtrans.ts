import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";
import { reportError } from "@/lib/report-error";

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

interface PurchaseStatus {
	slug: string;
	message: string;
	isError: boolean;
}

export function useMidtrans() {
	const [purchaseStatus, setPurchaseStatus] = useState<PurchaseStatus | null>(null);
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
		if (!FEATURE_FLAGS.payments) return;

		const showStatus = (message: string) => setPurchaseStatus({ slug, message, isError: false });
		const showError = (message: string) => setPurchaseStatus({ slug, message, isError: true });

		setPurchaseStatus(null);
		try {
			const data = await transactionMutation.mutateAsync({ slug });
			if (data.token) {
				const snap = window.snap;
				if (!snap) {
					reportError(new Error("Midtrans Snap script not loaded"), { source: "payment" });
					showError("Layanan pembayaran belum siap. Muat ulang halaman lalu coba lagi.");
					return;
				}
				snap.pay(data.token, {
					onSuccess: () => {
						showStatus("Pembayaran diterima.");
						void queryClient.invalidateQueries({ queryKey: orpc.transaction.status.key() });
						void refreshSession(queryClient).then(() => router.invalidate());
					},
					onPending: () => {
						showStatus("Menunggu pembayaran.");
					},
					onError: () => {
						reportError(new Error("Midtrans Snap payment error"), { source: "payment" });
						showError("Pembayaran gagal diproses. Coba metode pembayaran lain atau ulangi.");
					},
					onClose: () => {
						showStatus("Pembayaran dibatalkan.");
					},
				});
			} else {
				window.location.assign(data.redirectUrl);
			}
		} catch {
			showError("Gagal memproses pembayaran. Periksa koneksi internet dan coba lagi.");
		}
	};

	return {
		handlePurchase,
		purchaseStatus,
		isPending: FEATURE_FLAGS.payments ? transactionMutation.isPending : false,
		pendingSlug:
			FEATURE_FLAGS.payments && transactionMutation.isPending ? transactionMutation.variables?.slug : undefined,
	};
}
