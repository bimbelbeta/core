import { CoinsIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";

interface CreditOptionProps {
	onUseCredit?: () => void;
	isLoading?: boolean;
}

export function CreditOption({ onUseCredit, isLoading = false }: CreditOptionProps) {
	const { data, isLoading: isBalanceLoading } = useQuery(orpc.credit.balance.queryOptions());
	const balance = data?.balance ?? 0;
	const hasCredits = balance > 0;

	if (!hasCredits) return null;

	return (
		<div className="rounded-lg border-2 border-yellow-300/60 bg-yellow-100/50 p-4">
			<div className="flex items-center gap-3">
				<div className="rounded-full bg-yellow-100/50 p-2">
					<CoinsIcon size={20} weight="fill" className="text-yellow-800" />
				</div>
				<div className="flex-1">
					<Typography tone="warning" weight="medium" variant="body">
						Gunakan Kredit Tryout
					</Typography>
					<Typography tone="warning">
						Kamu punya <strong>{balance}</strong> kredit
					</Typography>
				</div>
			</div>
			<Button
				isPending={isLoading}
				onClick={onUseCredit}
				disabled={isLoading || isBalanceLoading}
				variant="warning"
				className="mt-3 w-full"
			>
				{
					<>
						<CoinsIcon size={18} weight="fill" className="mr-1" />
						Gunakan 1 Kredit
					</>
				}
			</Button>
		</div>
	);
}
