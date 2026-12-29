import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import { CheckIcon, MinusIcon } from "@phosphor-icons/react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatRupiah } from "@/lib/formatter";
import type { BodyOutputs } from "@/lib/orpc";
import { isSubscriptionVariant } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { usePremium } from "../-hooks/use-premium";

export type Plan = Pick<
	BodyOutputs["product"]["list"]["items"][number],
	"slug" | "name" | "price" | "credits" | "type" | "variant" | "fixedExpiryMonth" | "fixedExpiryDay" | "durationDays"
>;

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
	return (
		<>
			<MinusIcon className="text-muted-foreground/40 size-3.5" aria-hidden="true" />
			<span className="sr-only">Tidak termasuk</span>
		</>
	);
}

function Tick() {
	return (
		<>
			<CheckIcon className="text-primary size-3.5" weight="bold" aria-hidden="true" />
			<span className="sr-only">Termasuk</span>
		</>
	);
}

export function PlanTable() {
	const { subscriptionProducts, productProducts, isPremium, handlePurchase, purchaseStatus, isPending, pendingSlug } =
		usePremium();
	const plans = [...(subscriptionProducts ?? []), ...(productProducts ?? [])];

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
		<div className="overflow-x-auto overscroll-x-contain">
			<table aria-label="Perbandingan paket" className="w-full border-separate border-spacing-0">
				<thead>
					<tr>
						<th
							scope="col"
							className="sticky left-0 z-10 min-w-28 bg-white px-4 pt-3 pb-2 text-left align-top font-normal"
						>
							<Typography variant="item">Paket</Typography>
						</th>
						{plans.map((plan) => {
							const { isPremiumPlan, validity } = planMeta(plan);
							const typeLabel = isPremiumPlan ? "Langganan" : "Kredit";
							return (
								<th
									key={plan.slug}
									scope="col"
									className={cn(
										"min-w-36 space-y-0.5 border-l px-4 pt-3 pb-2 text-left align-top font-normal",
										isPremiumPlan && "border-t-primary bg-primary-100 border-t-2",
									)}
								>
									<Typography variant="item" clampTwoLines title={plan.name}>
										{plan.name}
									</Typography>
									<Typography variant="section" as="p" tabularNums>
										{formatRupiah(plan.price)}
									</Typography>
									<Typography variant="caption" tabularNums>
										{typeLabel} · {validity ?? "sekali bayar"}
									</Typography>
								</th>
							);
						})}
					</tr>
				</thead>

				<tbody>
					<tr>
						<th scope="row" className="sticky left-0 z-10 min-w-28 border-b bg-white px-4 pt-0 pb-3 font-normal">
							<span className="sr-only">Pilih paket</span>
						</th>
						{plans.map((plan) => {
							const { isPremiumPlan } = planMeta(plan);
							const isOwned = isPremium && isPremiumPlan;
							return (
								<td
									key={plan.slug}
									className={cn(
										"min-w-36 border-b border-l px-4 pt-0 pb-3 align-bottom",
										isPremiumPlan && "bg-primary-100",
									)}
								>
									<Button
										size="sm"
										variant="outline"
										className="w-full"
										isPending={pendingSlug === plan.slug}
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
								</td>
							);
						})}
					</tr>

					<tr>
						<th
							scope="colgroup"
							colSpan={plans.length + 1}
							className="text-foreground/80 bg-muted/40 border-b text-left text-sm font-medium"
						>
							<span className="sticky left-0 inline-block px-4 py-2">Yang kamu dapatkan</span>
						</th>
					</tr>

					{rows.map((row, rowIndex) => (
						<tr key={row.label}>
							<th
								scope="row"
								className={cn(
									"text-muted-foreground sticky left-0 z-10 min-w-28 bg-white px-4 py-2 text-left text-sm font-normal",
									rowIndex < rows.length - 1 && "border-b",
								)}
							>
								{row.label}
							</th>
							{plans.map((plan) => {
								const { isPremiumPlan } = planMeta(plan);
								return (
									<td
										key={plan.slug}
										className={cn(
											"min-w-36 border-l px-4 py-2 text-center align-middle text-sm tabular-nums",
											rowIndex < rows.length - 1 && "border-b",
											isPremiumPlan && "bg-primary-100",
										)}
									>
										<div className="flex items-center justify-center">{row.render(plan)}</div>
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
