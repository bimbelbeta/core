import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";

export function useMidtrans() {
	const queryClient = useQueryClient();
	const router = useRouter();
	const transactionMutation = useMutation(orpc.transaction.subscribe.mutationOptions());
	const [token, setToken] = useState<string | undefined>();

	useEffect(() => {
		if (!FEATURE_FLAGS.payments) return;

		const midtransScriptUrl = import.meta.env.PROD
			? "https://app.midtrans.com/snap/snap.js"
			: "https://app.sandbox.midtrans.com/snap/snap.js";
		const scriptTag = document.createElement("script");
		scriptTag.src = midtransScriptUrl;
		const midtransClientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY ?? "";
		scriptTag.setAttribute("data-client-key", midtransClientKey);
		document.body.appendChild(scriptTag);
		return () => {
			document.body.removeChild(scriptTag);
		};
	}, []);

	useEffect(() => {
		if (!FEATURE_FLAGS.payments) return;

		if (token) {
			// @ts-expect-error - Midtrans Snap is loaded globally
			window.snap.pay(token, {
				onSuccess: () => {
					toast.success("Pembayaran berhasil!");
					queryClient.invalidateQueries({ queryKey: orpc.transaction.status.key() });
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
		}
	}, [token, queryClient, router]);

	const handlePurchase = async (slug: string) => {
		if (!FEATURE_FLAGS.payments) {
			toast.info("Pembayaran belum tersedia. Segera hadir.");
			return;
		}

		try {
			const data = await transactionMutation.mutateAsync({ slug });
			if (data.token) setToken(data.token);
			else window.location.assign(data.redirectUrl);
		} catch (err) {
			if (err instanceof Error) {
				toast.error(err.message);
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
