import { cn } from "@/lib/utils";

const dots = ["bg-primary", "bg-primary/70 animation-delay-150", "bg-primary/40 animation-delay-300"] as const;

export default function Loader({ className }: { className?: string }) {
	return (
		<output aria-label="Memuat" className={cn("flex min-h-96 w-full items-center justify-center gap-2", className)}>
			{dots.map((dot) => (
				<span key={dot} className={cn("size-3 animate-bounce rounded-full motion-reduce:animate-pulse", dot)} />
			))}
		</output>
	);
}
