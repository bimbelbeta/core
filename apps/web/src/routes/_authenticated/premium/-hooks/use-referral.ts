import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/error-message";
import { refreshSession } from "@/lib/get-user";
import { orpc } from "@/lib/orpc";

type ReferralRedemptionState =
	| { kind: "idle" }
	| { kind: "validationError"; message: string }
	| { kind: "redeemed"; reward: { premiumExpiresAt: Date; premiumDays: number }; showCelebration: boolean };

export function useReferral() {
	const queryClient = useQueryClient();
	const router = useRouter();
	const [referralCode, setReferralCodeState] = useState("");
	const [redemptionState, setRedemptionState] = useState<ReferralRedemptionState>({ kind: "idle" });

	const redeemMutation = useMutation(
		orpc.referral.redeem.mutationOptions({
			onSuccess: (redemptionResult) => {
				setRedemptionState({ kind: "redeemed", reward: redemptionResult, showCelebration: true });
				setReferralCodeState("");
				void refreshSession(queryClient).then(() => router.invalidate());
			},
		}),
	);

	const setCode = (nextCode: string) => {
		setReferralCodeState(nextCode);
		setRedemptionState({ kind: "idle" });
		redeemMutation.reset();
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		const trimmedCode = referralCode.trim();
		if (!trimmedCode) return;
		if (!/^[A-Za-z0-9]+$/.test(trimmedCode)) {
			setRedemptionState({ kind: "validationError", message: "Kode hanya boleh berisi huruf dan angka." });
			return;
		}
		redeemMutation.mutate({ code: trimmedCode });
	};

	const dismissCelebration = () => {
		setRedemptionState((currentState) =>
			currentState.kind === "redeemed" ? { ...currentState, showCelebration: false } : currentState,
		);
	};

	return {
		code: referralCode,
		setCode,
		error:
			redemptionState.kind === "validationError"
				? redemptionState.message
				: redeemMutation.error && getErrorMessage(redeemMutation.error),
		success: redemptionState.kind === "redeemed" ? redemptionState.reward : null,
		celebrate: redemptionState.kind === "redeemed" && redemptionState.showCelebration,
		dismissCelebration,
		isPending: redeemMutation.isPending,
		handleSubmit,
	};
}
