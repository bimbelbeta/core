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
				<Typography variant="section" as="h2">
					Keamanan
				</Typography>
			</div>

			<Card variant="flush">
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
			className="group hover:bg-muted active:bg-muted/80 focus-visible:ring-ring/50 flex min-h-12 w-full cursor-(--cursor-interactive) items-center justify-between gap-3 px-4 text-left text-sm transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-inset sm:px-5"
		>
			<span className={cn(destructive ? "text-red-200" : "text-foreground")}>{label}</span>
			<CaretRightIcon
				weight="bold"
				className="text-muted-foreground size-3.5 shrink-0 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5"
			/>
		</button>
	);
}
