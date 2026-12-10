import { cn } from "@/lib/utils";

function FieldError({
	className,
	errors,
	...props
}: React.ComponentProps<"div"> & { errors: Array<string | { message?: string } | undefined> }) {
	const messages = [
		...new Set(
			errors.flatMap((error) => (typeof error === "string" ? [error] : error?.message ? [error.message] : [])),
		),
	];
	if (messages.length === 0) return null;
	return (
		<div role="alert" data-slot="field-error" className={cn("text-destructive text-xs", className)} {...props}>
			{messages.length === 1 ? (
				messages[0]
			) : (
				<ul className="ml-4 flex list-disc flex-col gap-1">
					{messages.map((message) => (
						<li key={message}>{message}</li>
					))}
				</ul>
			)}
		</div>
	);
}

export { FieldError };
