import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/error-message";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";

type ReferralStatus =
	| { kind: "idle" }
	| { kind: "localError"; message: string }
	| { kind: "success"; data: { premiumExpiresAt: Date; premiumDays: number }; celebrating: boolean };

export function useReferral() {
	const queryClient = useQueryClient();
	const router = useRouter();
	const [code, setCodeState] = useState("");
	const [status, setStatus] = useState<ReferralStatus>({ kind: "idle" });

	const redeemMutation = useMutation(
		orpc.referral.redeem.mutationOptions({
			onSuccess: (res) => {
				setStatus({ kind: "success", data: res, celebrating: true });
				setCodeState("");
				void refreshSession(queryClient).then(() => router.invalidate());
			},
		}),
	);

	const setCode = (next: string) => {
		setCodeState(next);
		setStatus({ kind: "idle" });
		redeemMutation.reset();
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		const trimmed = code.trim();
		if (!trimmed) return;
		if (!/^[A-Za-z0-9]+$/.test(trimmed)) {
			setStatus({ kind: "localError", message: "Kode hanya boleh berisi huruf dan angka." });
			return;
		}
		redeemMutation.mutate({ code: trimmed });
	};

	const dismissCelebration = () => {
		setStatus((prev) => (prev.kind === "success" ? { ...prev, celebrating: false } : prev));
	};

	return {
		code,
		setCode,
		error:
			status.kind === "localError" ? status.message : redeemMutation.error && getErrorMessage(redeemMutation.error),
		success: status.kind === "success" ? status.data : null,
		celebrate: status.kind === "success" && status.celebrating,
		dismissCelebration,
		isPending: redeemMutation.isPending,
		handleSubmit,
	};
}
