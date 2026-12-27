import { CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useDone } from "@/components/ui/use-done";
import { cn } from "@/lib/utils";

function Copyable({ value, children, className }: { value: string; children?: React.ReactNode; className?: string }) {
	const [isCopied, showCopied] = useDone();

	return (
		<span data-slot="copyable" className={cn("inline-flex min-w-0 items-center gap-1", className)}>
			<span className="min-w-0 truncate">{children ?? value}</span>
			<Button
				type="button"
				size="icon-xs"
				variant="ghost"
				isDone={isCopied}
				aria-label={isCopied ? `${value} disalin` : `Salin ${value}`}
				onClick={() => {
					navigator.clipboard
						.writeText(value)
						.then(() => showCopied(`${value} disalin`))
						.catch(() => {});
				}}
			>
				<CopyIcon className="size-3.5" />
			</Button>
		</span>
	);
}

export { Copyable };
