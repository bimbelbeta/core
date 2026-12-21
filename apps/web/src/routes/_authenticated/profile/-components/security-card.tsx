import { CaretRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { LogoutDialog } from "@/components/shared/logout-dialog";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { ChangePasswordDialog } from "./change-password-dialog";

export function SecurityCard({ className }: { className?: string }) {
	const [isPasswordOpen, setIsPasswordOpen] = useState(false);
	const [isLogoutOpen, setIsLogoutOpen] = useState(false);

	return (
		<section className={cn("flex flex-col rounded-2xl bg-white px-5 py-4 shadow-xs", className)}>
			<div className="border-b border-neutral-200 pb-1.5">
				<Typography variant="title" as="h2" weight="bold">
					Keamanan
				</Typography>
			</div>

			<div className="divide-y divide-neutral-200">
				<SecurityAction label="Ubah password" onClick={() => setIsPasswordOpen(true)} />
				<SecurityAction label="Keluar" destructive onClick={() => setIsLogoutOpen(true)} />
			</div>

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
			className="group flex w-full cursor-pointer items-center justify-between py-3.5 text-left text-sm outline-none focus-visible:underline"
		>
			<span className={cn(destructive ? "text-red-200" : "text-foreground")}>{label}</span>
			<CaretRightIcon
				weight="bold"
				className="size-3.5 text-neutral-600 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5"
			/>
		</button>
	);
}
