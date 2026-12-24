import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useRetakeTryout } from "../-hooks/use-retake-tryout";
import { StartTryoutDialog } from "./start-tryout-dialog";

export function RetakeButton({
	tryoutId,
	withIcon,
	size,
	className,
	disabled,
}: {
	tryoutId: number;
	withIcon?: boolean;
	size?: "default" | "sm";
	className?: string;
	disabled?: boolean;
}) {
	const retake = useRetakeTryout();

	return (
		<StartTryoutDialog
			trigger={
				<Button variant="outline-secondary" size={size} className={className} disabled={disabled}>
					{withIcon && <ArrowCounterClockwiseIcon className="size-4" weight="bold" />}
					Kerjakan ulang
				</Button>
			}
			title="Kerjakan ulang tryout ini?"
			confirmLabel="Kerjakan ulang"
			error={retake.error}
			onConfirm={async () => {
				await retake.mutateAsync({ id: tryoutId, retake: true });
			}}
		/>
	);
}
