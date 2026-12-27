import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { useNow } from "@/hooks/use-now";
import { orpc } from "@/lib/orpc";
import { isSubscriptionVariant } from "@/lib/schemas";
import { useMidtrans } from "./use-midtrans";

export function usePremium() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const { handlePurchase, purchaseStatus, isPending, pendingSlug } = useMidtrans();
	const creditBalanceQuery = useQuery(orpc.credit.balance.queryOptions());
	const productsQuery = useQuery(orpc.product.list.queryOptions({ input: { limit: 100 } }));
	const now = useNow(60_000);
	const isPremium = hasActivePremium(session?.user.premiumExpiresAt, new Date(now));
	const creditBalance = creditBalanceQuery.data?.balance ?? 0;

	const sortedProducts = productsQuery.data
		? [...productsQuery.data.items].sort((left, right) => {
				const aIsSubscription = isSubscriptionVariant(left.variant);
				const bIsSubscription = isSubscriptionVariant(right.variant);
				if (aIsSubscription && !bIsSubscription) return -1;
				if (!aIsSubscription && bIsSubscription) return 1;
				return 0;
			})
		: undefined;

	const subscriptionProducts = sortedProducts?.filter((product) => isSubscriptionVariant(product.variant));
	const productProducts = sortedProducts?.filter((product) => !isSubscriptionVariant(product.variant));

	return {
		productsQuery,
		subscriptionProducts,
		productProducts,
		isPremium,
		creditBalance,
		handlePurchase,
		purchaseStatus,
		isPending,
		pendingSlug,
	};
}
