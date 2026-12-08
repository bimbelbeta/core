import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import * as m from "motion/react-m";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { AccessCodeInput } from "./access-code-input";
import { CreditOption } from "./credit-option";
import { UploadPaymentProof } from "./upload-payment-proof";

interface TryoutStartConfirmationProps {
	children: React.ReactNode;
	disabled?: boolean;
	tryoutId?: number;
}

type DialogStep = "notice" | "submit-url" | "premium";

export function TryoutStartConfirmation({ children, disabled = false, tryoutId }: TryoutStartConfirmationProps) {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const isPremium = hasActivePremium(session?.user.premiumExpiresAt);

	const featuredTryoutQuery = useQuery({
		...orpc.tryout.featured.queryOptions(),
		enabled: tryoutId === undefined,
	});
	const creditBalanceQuery = useQuery(orpc.credit.balance.queryOptions());
	const targetTryoutId = tryoutId ?? featuredTryoutQuery.data?.id;

	const hasCredits = (creditBalanceQuery.data?.balance ?? 0) > 0;

	const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
	const [errors, setErrors] = useState<string | null>(null);
	const [isOpen, setIsOpen] = useState(false);
	const [step, setStep] = useState<DialogStep>(isPremium ? "premium" : "notice");
	const router = useRouter();

	const startTryoutMutation = useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: () => {
				setIsOpen(false);
				creditBalanceQuery.refetch();
				if (targetTryoutId)
					router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: targetTryoutId.toString() } });
			},
		}),
	);

	if (!targetTryoutId) return null;

	const handleStart = () => {
		setErrors(null);
		if (isPremium) {
			startTryoutMutation.mutate({ id: targetTryoutId });
		} else {
			if (!uploadedUrl) {
				setErrors("Silakan upload bukti pembayaran terlebih dahulu");
				return;
			}
			startTryoutMutation.mutate({ id: targetTryoutId, imageUrl: uploadedUrl });
		}
	};

	const handleStartWithCredit = () => {
		setErrors(null);
		startTryoutMutation.mutate({ id: targetTryoutId, useCredit: true });
	};

	const handleStartWithAccessCode = (code: string) => {
		setErrors(null);
		startTryoutMutation.mutate({ id: targetTryoutId, accessCode: code });
	};

	const handleOpenChange = (open: boolean) => {
		setIsOpen(open);
		if (!open) {
			setStep(isPremium ? "premium" : "notice");
			setUploadedUrl(null);
			setErrors(null);
		}
	};

	const handleTryoutGratis = () => {
		setStep("submit-url");
	};

	const handleBeliPaket = () => {
		setIsOpen(false);
		router.navigate({ to: "/premium" });
	};

	const handleUploadComplete = (url: string) => {
		setUploadedUrl(url);
		setErrors(null);
	};

	const handleUploadError = () => {
		setUploadedUrl(null);
	};

	const errorMessage = errors ?? startTryoutMutation.error?.message ?? null;

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild disabled={disabled}>
				{children}
			</DialogTrigger>
			<DialogContent>
				{step === "premium" && <PremiumStepContent isPending={startTryoutMutation.isPending} onStart={handleStart} />}
				{step === "notice" && (
					<NoticeStepContent
						hasCredits={hasCredits}
						isPending={startTryoutMutation.isPending}
						errorMessage={errorMessage}
						onUseCredit={handleStartWithCredit}
						onSubmitAccessCode={handleStartWithAccessCode}
						onTryoutGratis={handleTryoutGratis}
						onBeliPaket={handleBeliPaket}
					/>
				)}
				{step === "submit-url" && (
					<SubmitProofStepContent
						uploadedUrl={uploadedUrl}
						isPending={startTryoutMutation.isPending}
						errorMessage={errorMessage}
						onUploadComplete={handleUploadComplete}
						onUploadError={handleUploadError}
						onStart={handleStart}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

function PremiumStepContent({ isPending, onStart }: { isPending: boolean; onStart: () => void }) {
	return (
		<>
			<DialogHeader>
				<DialogTitle>Mulai Tryout</DialogTitle>
				<DialogDescription>Kamu siap memulai tryout ini.</DialogDescription>
			</DialogHeader>
			<DialogFooter>
				<Button isPending={isPending} onClick={onStart} disabled={isPending} className="w-full">
					{"Mulai Tryout"}
				</Button>
			</DialogFooter>
		</>
	);
}

function NoticeStepContent({
	hasCredits,
	isPending,
	errorMessage,
	onUseCredit,
	onSubmitAccessCode,
	onTryoutGratis,
	onBeliPaket,
}: {
	hasCredits: boolean;
	isPending: boolean;
	errorMessage: string | null;
	onUseCredit: () => void;
	onSubmitAccessCode: (code: string) => void;
	onTryoutGratis: () => void;
	onBeliPaket: () => void;
}) {
	return (
		<>
			<m.div
				key="notice"
				initial={{ opacity: 0, x: 50 }}
				animate={{ opacity: 1, x: 0 }}
				exit={{ opacity: 0, x: -50 }}
				transition={{ duration: 0.3, ease: "easeOut" }}
			>
				<DialogHeader>
					<DialogTitle>Pilih Metode</DialogTitle>
					<DialogDescription>Pilih cara untuk memulai tryout ini.</DialogDescription>
				</DialogHeader>
				<div className="space-y-4 pt-4">
					<CreditOption onUseCredit={onUseCredit} isLoading={isPending} />
					<DialogFooter className="flex flex-col sm:flex-col">
						<AccessCodeInput onSubmit={onSubmitAccessCode} isLoading={isPending} />
						<Button onClick={onTryoutGratis} variant={hasCredits ? "outline" : "default"} className="w-full">
							{hasCredits ? "Upload Bukti Pembayaran" : "Tryout Gratis"}
						</Button>
						<Button variant="outline" onClick={onBeliPaket} className="w-full">
							Beli Paket
						</Button>
					</DialogFooter>
				</div>
			</m.div>
			{errorMessage && <Typography tone="destructive">{errorMessage}</Typography>}
		</>
	);
}

function SubmitProofStepContent({
	uploadedUrl,
	isPending,
	errorMessage,
	onUploadComplete,
	onUploadError,
	onStart,
}: {
	uploadedUrl: string | null;
	isPending: boolean;
	errorMessage: string | null;
	onUploadComplete: (url: string) => void;
	onUploadError: () => void;
	onStart: () => void;
}) {
	return (
		<m.div
			key="submit-url"
			initial={{ opacity: 0, x: 50 }}
			animate={{ opacity: 1, x: 0 }}
			exit={{ opacity: 0, x: -50 }}
			transition={{ duration: 0.3, ease: "easeOut" }}
		>
			<DialogHeader>
				<DialogTitle>Upload Bukti Pembayaran</DialogTitle>
				<DialogDescription>Untuk melanjutkan, silakan upload bukti pembayaran Anda (maksimal 5MB).</DialogDescription>
			</DialogHeader>
			<div className="space-y-4 pt-4">
				<UploadPaymentProof
					onUploadComplete={onUploadComplete}
					onError={onUploadError}
					onRemove={onUploadError}
					disabled={isPending}
				/>
				{errorMessage && <Typography tone="destructive">{errorMessage}</Typography>}
				<DialogFooter>
					<Button isPending={isPending} onClick={onStart} disabled={isPending || !uploadedUrl} className="w-full">
						{"Mulai Tryout"}
					</Button>
				</DialogFooter>
			</div>
		</m.div>
	);
}
