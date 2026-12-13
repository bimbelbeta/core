import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useRetakeTryout } from "../-hooks/use-retake-tryout";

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
		<Button
			variant="outline-secondary"
			size={size}
			className={className}
			isPending={retake.isPending}
			disabled={disabled || retake.isPending}
			onClick={() => retake.mutate({ id: tryoutId, retake: true })}
		>
			{withIcon && <ArrowCounterClockwiseIcon className="size-4" weight="bold" />}
			Kerjakan Ulang
		</Button>
	);
}
