import { CoinsIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { PageBanner, PageBannerPill } from "@/components/ui/page-banner";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

export function PremiumHeader() {
	const creditBalanceQuery = useQuery(orpc.credit.balance.queryOptions());
	const creditBalance = creditBalanceQuery.data?.balance ?? 0;

	return (
		<PageBanner
			title="Premium & Paket Tryout"
			description="Investasikan masa depanmu sekarang! Dapatkan akses penuh ke semua fitur atau beli paket tryout sesuai kebutuhanmu."
			image={{ src: "/images/main-card-kelas.webp", alt: "Premium Avatar" }}
		>
			<div className="min-h-8">
				{creditBalance > 0 && (
					<PageBannerPill>
						<CoinsIcon weight="fill" className="text-yellow-300" />
						<span className="tabular-nums">
							Kredit Tryout: <strong>{formatCount(creditBalance)}</strong>
						</span>
					</PageBannerPill>
				)}
			</div>
		</PageBanner>
	);
}
