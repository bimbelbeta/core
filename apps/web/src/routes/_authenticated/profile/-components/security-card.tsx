import { CaretRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { useLogout } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";
import { ChangePasswordDialog } from "./change-password-dialog";

export function SecurityCard({ className }: { className?: string }) {
	const [isPasswordOpen, setIsPasswordOpen] = useState(false);
	const { confirmLogout } = useLogout();

	return (
		<section className={className}>
			<div className="mb-4 flex min-h-9 items-center">
				<Typography variant="subtitle2" as="h2">
					Keamanan
				</Typography>
			</div>

			<Card variant="section">
				<div className="divide-y">
					<SecurityAction label="Ubah password" onClick={() => setIsPasswordOpen(true)} />
					<SecurityAction label="Keluar" destructive onClick={() => void confirmLogout()} />
				</div>
			</Card>

			<ChangePasswordDialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen} />
		</section>
	);
}

function SecurityAction({
	label,
	destructive = false,
	onClick,
}: {
	label: string;
	destructive?: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="group flex min-h-11 w-full cursor-(--cursor-interactive) items-center justify-between py-3.5 text-left text-sm transition-opacity duration-150 outline-none focus-visible:underline active:opacity-70"
		>
			<span className={cn(destructive ? "text-red-200" : "text-foreground")}>{label}</span>
			<CaretRightIcon
				weight="bold"
				className="text-muted-foreground size-3.5 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5"
			/>
		</button>
	);
}
