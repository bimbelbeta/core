import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { LinkComponentProps } from "@tanstack/react-router";
import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { getLastSearch } from "@/lib/last-search";
import { cn } from "@/lib/utils";

function AdminPageRoot({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			className={cn(
				"admin-tables mx-auto flex min-h-full w-full max-w-[1400px] shrink-0 flex-col gap-3 p-4 pb-[max(2rem,env(safe-area-inset-bottom,0px))] sm:gap-4 sm:p-5",
				className,
			)}
			{...props}
		/>
	);
}

function AdminPageContent({ className, ...props }: ComponentProps<"div">) {
	return <div className={cn("flex min-h-0 flex-1 flex-col gap-3", className)} {...props} />;
}

function AdminPageHeader({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
	return (
		<div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
			<div className="flex min-w-0 flex-col gap-1">{children}</div>
			{actions && <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
		</div>
	);
}

const adminBackLinkClassName =
	"text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 text-meta mb-1.5 inline-flex items-center gap-1 self-start rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2";

function AdminBackLink({
	className,
	children,
	...props
}: Omit<LinkComponentProps<"a">, "children"> & { children: ReactNode }) {
	return (
		<Link
			className={cn(adminBackLinkClassName, className)}
			search={props.to ? getLastSearch(props.to) : undefined}
			{...props}
		>
			<ArrowLeftIcon className="size-3" />
			{children}
		</Link>
	);
}

function AdminBackButton({ className, children, ...props }: ComponentProps<"button">) {
	return (
		<button type="button" className={cn(adminBackLinkClassName, className)} {...props}>
			<ArrowLeftIcon className="size-3" />
			{children}
		</button>
	);
}

interface AdminSectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	title: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
}

function AdminSection({ className, title, description, actions, children, ...props }: AdminSectionProps) {
	return (
		<section className={cn("flex flex-col gap-3", className)} {...props}>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1">
					<Typography variant="section">{title}</Typography>
					{description && (
						<Typography variant="body" tone="muted">
							{description}
						</Typography>
					)}
				</div>
				{actions}
			</div>
			{children}
		</section>
	);
}

interface AdminFieldRowProps {
	label: string;
	hint?: ReactNode;
	name?: string;
	htmlFor?: string;
	invalid?: boolean;
	optional?: boolean;
	children: ReactNode;
	className?: string;
}

function AdminFieldRow({ label, hint, name, htmlFor, invalid, optional, children, className }: AdminFieldRowProps) {
	return (
		<Field variant="row" name={name} invalid={invalid ? true : undefined} className={className}>
			{/* eslint-disable-next-line design-tokens/on-scale -- centers the 14px label on a 36px control */}
			<div className="min-w-0 md:pt-2.75">
				<FieldLabel htmlFor={htmlFor}>
					{label}
					{optional && <span className="text-muted-foreground font-normal">(Opsional)</span>}
				</FieldLabel>
				{hint && <FieldDescription className="mt-1">{hint}</FieldDescription>}
			</div>
			<div className="min-w-0">{children}</div>
		</Field>
	);
}

function AdminFormShell({ className, ...props }: ComponentProps<"div">) {
	return <div className={cn("flex w-full max-w-220 flex-col gap-4", className)} {...props} />;
}

function AdminInfoListSkeleton({ labels }: { labels: string[] }) {
	return (
		<Card variant="list">
			{labels.map((label) => (
				<div key={label} className="flex items-center justify-between gap-3">
					<span className="text-muted-foreground min-w-0">{label}</span>
					<Skeleton className="h-3 w-20 shrink-0" />
				</div>
			))}
		</Card>
	);
}

function AdminTitleSkeleton() {
	return (
		<div className="flex h-7 items-center">
			<Skeleton className="h-5.5 w-64 max-w-full" />
		</div>
	);
}

export {
	AdminBackButton,
	AdminBackLink,
	AdminFieldRow,
	AdminFormShell,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminInfoListSkeleton,
	AdminTitleSkeleton,
	AdminSection,
};
