import { CaretRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { LogoutDialog } from "@/components/shared/logout-dialog";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { ChangePasswordDialog } from "./change-password-dialog";

export function SecurityCard({ className }: { className?: string }) {
	const [isPasswordOpen, setIsPasswordOpen] = useState(false);
	const [isLogoutOpen, setIsLogoutOpen] = useState(false);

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
					<SecurityAction label="Keluar" destructive onClick={() => setIsLogoutOpen(true)} />
				</div>
			</Card>

			<ChangePasswordDialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen} />
			<LogoutDialog open={isLogoutOpen} onOpenChange={setIsLogoutOpen} />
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
			className="group flex w-full cursor-(--cursor-interactive) items-center justify-between py-4 text-left text-sm outline-none first:pt-0 last:pb-0 focus-visible:underline"
		>
			<span className={cn(destructive ? "text-red-200" : "text-foreground")}>{label}</span>
			<CaretRightIcon
				weight="bold"
				className="text-muted-foreground size-3.5 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5"
			/>
		</button>
	);
}
