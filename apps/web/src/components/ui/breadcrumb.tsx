import { CaretRightIcon } from "@phosphor-icons/react";
import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

function Breadcrumb({ ...props }: ComponentProps<"nav">) {
	return <nav aria-label="breadcrumb" data-slot="breadcrumb" {...props} />;
}

function BreadcrumbList({ className, ...props }: ComponentProps<"ol">) {
	return (
		<ol
			data-slot="breadcrumb-list"
			className={cn(
				"text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm wrap-break-word sm:gap-2.5",
				className,
			)}
			{...props}
		/>
	);
}

function BreadcrumbItem({ className, ...props }: ComponentProps<"li">) {
	return (
		<li data-slot="breadcrumb-item" className={cn("inline-flex min-w-0 items-center gap-1.5", className)} {...props} />
	);
}

function BreadcrumbLink({ className, render, ...props }: Omit<PartProps<"a">, "className"> & { className?: string }) {
	return renderElement(
		"a",
		{
			"data-slot": "breadcrumb-link",
			className: cn("hover:text-foreground transition-colors duration-150 ease-(--ease-out)", className),
			...props,
		},
		render,
	);
}

function BreadcrumbPage({ className, ...props }: ComponentProps<"span">) {
	return (
		<span
			data-slot="breadcrumb-page"
			aria-current="page"
			className={cn("text-foreground min-w-0 font-normal wrap-break-word", className)}
			{...props}
		/>
	);
}

function BreadcrumbSeparator({ children, className, ...props }: ComponentProps<"li">) {
	return (
		<li
			data-slot="breadcrumb-separator"
			role="presentation"
			aria-hidden="true"
			className={cn("[&>svg]:size-3.5", className)}
			{...props}
		>
			{children ?? <CaretRightIcon />}
		</li>
	);
}

export { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator };
