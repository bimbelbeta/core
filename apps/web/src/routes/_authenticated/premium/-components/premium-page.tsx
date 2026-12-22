import { EmptyState } from "@/components/shared/empty-state";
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
				) : productsQuery.isError ? (
					<EmptyState title="Gagal memuat paket" desc="Periksa koneksi internet lalu muat ulang halaman." />
				) : plans.length === 0 ? (
					<EmptyState
						title="Belum ada paket tersedia"
						desc="Paket langganan dan kredit tryout akan tampil di sini saat sudah tersedia."
					/>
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
