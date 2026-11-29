import { cn } from "@/lib/utils";

const dots = ["bg-primary", "bg-primary/70", "bg-primary/40"] as const;

export default function Loader({ className }: { className?: string }) {
	return (
		<div
			role="status"
			aria-label="Memuat"
			className={cn("flex min-h-[60vh] w-full items-center justify-center gap-2", className)}
		>
			{dots.map((color, index) => (
				<span
					key={color}
					className={cn("size-3 animate-bounce rounded-full motion-reduce:animate-pulse", color)}
					style={{ animationDelay: `${index * 150}ms` }}
				/>
			))}
		</div>
	);
}
