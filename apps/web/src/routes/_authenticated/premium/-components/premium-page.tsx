import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { usePremium } from "../-hooks/use-premium";
import { PlanTable } from "./plan-table";
import { PlanTableSkeleton } from "./plan-table-skeleton";
import { PremiumHeader } from "./premium-header";
import { ReferralRow } from "./referral-row";

export function PremiumPage() {
	const { productsQuery, subscriptionProducts, productProducts } = usePremium();

	const plans = [...(subscriptionProducts ?? []), ...(productProducts ?? [])];

	return (
		<>
			<PremiumHeader />

			<section className="flex flex-col gap-2">
				{productsQuery.isLoading ? (
					<PlanTableSkeleton />
				) : productsQuery.isLoadingError ? (
					<Card variant="section">
						<ErrorState title="Paket gagal dimuat" error={productsQuery.error} onRetry={productsQuery.refetch} />
					</Card>
				) : plans.length === 0 ? (
					<Card variant="section">
						<EmptyState
							title="Belum ada paket tersedia"
							desc="Paket langganan dan kredit tryout akan tampil di sini saat sudah tersedia."
						/>
					</Card>
				) : (
					<Card variant="flush">
						<PlanTable />
						<ReferralRow />
					</Card>
				)}
			</section>
		</>
	);
}
