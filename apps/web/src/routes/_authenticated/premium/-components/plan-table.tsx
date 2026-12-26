import type { ProductVariant } from "@bimbelbeta/contract/common/enums";
import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import { CheckIcon, MinusIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatRupiah } from "@/lib/formatter";
import { isSubscriptionVariant } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { usePremium } from "../-hooks/use-premium";

export interface Plan {
	slug: string;
	name: string;
	price: string;
	credits: number | null;
	type: "product" | "subscription";
	variant: ProductVariant;
	fixedExpiryMonth?: number | null;
	fixedExpiryDay?: number | null;
	durationDays?: number | null;
}

function planMeta(plan: Plan) {
	const isPremiumPlan = plan.type === "subscription" || isSubscriptionVariant(plan.variant);

	const validity = (() => {
		if (plan.variant === "fixed_date" && plan.fixedExpiryMonth && plan.fixedExpiryDay) {
			const now = new Date();
			const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			let date = new Date(now.getFullYear(), plan.fixedExpiryMonth - 1, plan.fixedExpiryDay);
			if (date < today) {
				date = new Date(now.getFullYear() + 1, plan.fixedExpiryMonth - 1, plan.fixedExpiryDay);
			}
			return `s.d. ${formatDateMedium(date)}`;
		}
		if (plan.variant === "monthly" && plan.durationDays) return `${plan.durationDays} hari`;
		return null;
	})();

	const perTryout = !isPremiumPlan && plan.credits ? Number.parseFloat(plan.price) / plan.credits : null;

	return { isPremiumPlan, validity, perTryout };
}

function Dash() {
	return <MinusIcon className="text-muted-foreground/40 size-3.5" aria-label="tidak termasuk" />;
}

function Tick() {
	return <CheckIcon className="text-primary size-3.5" weight="bold" aria-label="termasuk" />;
}

export function PlanTable() {
	const { subscriptionProducts, productProducts, isPremium, handlePurchase, purchaseStatus, isPending } = usePremium();
	const plans = [...(subscriptionProducts ?? []), ...(productProducts ?? [])];
	const gridStyle: CSSProperties & Record<"--plan-count", number> = { "--plan-count": plans.length };

	const rows: { label: string; render: (plan: Plan) => React.ReactNode }[] = [
		{
			label: "Akses semua materi",
			render: (plan) => (planMeta(plan).isPremiumPlan ? <Tick /> : <Dash />),
		},
		{
			label: "Tryout tanpa batas",
			render: (plan) => (planMeta(plan).isPremiumPlan ? <Tick /> : <Dash />),
		},
		{
			label: "Pembahasan soal",
			render: (plan) =>
				planMeta(plan).isPremiumPlan ? <Tick /> : <span className="text-muted-foreground text-xs">Per tryout</span>,
		},
		{
			label: "Harga per tryout",
			render: (plan) => {
				const { isPremiumPlan, perTryout } = planMeta(plan);
				return perTryout ? (
					<span className="tabular-nums">{formatRupiah(perTryout)}</span>
				) : isPremiumPlan ? (
					<span className="text-muted-foreground text-xs">Termasuk</span>
				) : null;
			},
		},
		{
			label: "Masa aktif",
			render: (plan) => {
				const { isPremiumPlan, validity } = planMeta(plan);
				return isPremiumPlan ? (validity ?? "—") : "Tanpa kedaluwarsa";
			},
		},
	];

	return (
		<div className="overflow-x-auto">
			<div className="grid-cols-plan grid" style={gridStyle}>
				<div className="sticky left-0 z-10 flex flex-col border-b bg-white px-4 py-3">
					<Typography variant="subtitle4">Paket</Typography>
				</div>
				{plans.map((plan) => {
					const { isPremiumPlan, validity } = planMeta(plan);
					const isOwned = isPremium && isPremiumPlan;
					const typeLabel = isPremiumPlan ? "Langganan" : "Kredit";
					return (
						<div
							key={plan.slug}
							className={cn(
								"flex flex-col gap-0.5 border-b border-l px-4 py-3",
								isPremiumPlan && "border-t-primary bg-primary-100 border-t-2",
							)}
						>
							<Typography variant="subtitle4" clampTwoLines title={plan.name}>
								{plan.name}
							</Typography>
							<Typography variant="subtitle2" as="p" tabularNums>
								{formatRupiah(plan.price)}
							</Typography>
							<Typography variant="caption" tabularNums>
								{typeLabel} · {validity ?? "sekali bayar"}
							</Typography>
							<Button
								size="sm"
								variant="outline"
								className="mt-2 w-full"
								isPending={isPending}
								disabled={!FEATURE_FLAGS.payments || isOwned || isPending}
								onClick={() => handlePurchase(plan.slug)}
							>
								{isOwned
									? "Paket aktif"
									: !FEATURE_FLAGS.payments
										? "Segera hadir"
										: isPremiumPlan
											? "Langganan"
											: "Beli"}
							</Button>
							{purchaseStatus?.slug === plan.slug &&
								(purchaseStatus.isError ? (
									<ActionError error={purchaseStatus.message} className="mt-1" />
								) : (
									<Typography as="output" variant="caption" className="mt-1">
										{purchaseStatus.message}
									</Typography>
								))}
						</div>
					);
				})}

				<div className="text-foreground/80 bg-muted/40 col-span-full border-b text-sm font-medium">
					<span className="sticky left-0 inline-block px-4 py-2">Yang kamu dapatkan</span>
				</div>

				{rows.map((row, rowIndex) => (
					<div key={row.label} className="contents">
						<div
							className={cn(
								"text-muted-foreground sticky left-0 z-10 flex items-center bg-white px-4 py-2 text-sm",
								rowIndex < rows.length - 1 && "border-b",
							)}
						>
							{row.label}
						</div>
						{plans.map((plan) => {
							const { isPremiumPlan } = planMeta(plan);
							return (
								<div
									key={plan.slug}
									className={cn(
										"flex min-w-0 items-center justify-center border-l px-4 py-2 text-sm",
										rowIndex < rows.length - 1 && "border-b",
										isPremiumPlan && "bg-primary-100",
									)}
								>
									{row.render(plan)}
								</div>
							);
						})}
					</div>
				))}
			</div>
		</div>
	);
}
