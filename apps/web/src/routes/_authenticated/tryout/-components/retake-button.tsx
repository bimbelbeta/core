import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useRetakeTryout } from "../-hooks/use-retake-tryout";

export function RetakeButton({
	tryoutId,
	withIcon,
	size,
	className,
}: {
	tryoutId: number;
	withIcon?: boolean;
	size?: "default" | "sm";
	className?: string;
}) {
	const retake = useRetakeTryout();

	return (
		<Button
			variant="outline-secondary"
			size={size}
			className={className}
			isPending={retake.isPending}
			disabled={retake.isPending}
			onClick={() => retake.mutate({ id: tryoutId, retake: true })}
		>
			{withIcon && <ArrowCounterClockwiseIcon className="size-4" weight="bold" />}
			Kerjakan Ulang
		</Button>
	);
}
