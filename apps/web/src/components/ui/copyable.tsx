import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const iconClass =
	"col-start-1 row-start-1 size-3.5 transition duration-200 ease-(--ease-out) motion-reduce:transition-none";

function Copyable({ value, children, className }: { value: string; children?: React.ReactNode; className?: string }) {
	const [isCopied, setIsCopied] = useState(false);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		return () => {
			if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
		};
	}, []);

	return (
		<span data-slot="copyable" className={cn("inline-flex min-w-0 items-center gap-1", className)}>
			{children ?? value}
			<Button
				type="button"
				size="icon-xs"
				variant="ghost"
				aria-label={isCopied ? `${value} disalin` : `Salin ${value}`}
				onClick={() => {
					navigator.clipboard
						.writeText(value)
						.then(() => {
							setIsCopied(true);
							if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
							timeoutRef.current = setTimeout(() => setIsCopied(false), 1500);
						})
						.catch(() => {});
				}}
			>
				<span className="grid">
					<CopyIcon className={cn(iconClass, isCopied ? "scale-50 opacity-0" : "scale-100 opacity-100")} />
					<CheckIcon
						weight="bold"
						className={cn(iconClass, "text-green-800", isCopied ? "scale-100 opacity-100" : "scale-50 opacity-0")}
					/>
				</span>
			</Button>
		</span>
	);
}

export { Copyable };
