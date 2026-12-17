import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { LinkComponentProps } from "@tanstack/react-router";
import type * as React from "react";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

function AdminPageRoot({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			className={cn(
				"admin-tables mx-auto flex min-h-full w-full max-w-[1400px] shrink-0 flex-col gap-3 p-4 pb-8 sm:gap-4 sm:p-5",
				className,
			)}
			{...props}
		/>
	);
}

function AdminPageContent({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("flex min-h-0 flex-1 flex-col gap-3", className)} {...props} />;
}

function AdminPageHeader({ actions, children }: { actions?: React.ReactNode; children: React.ReactNode }) {
	return (
		<div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
			<div className="flex min-w-0 flex-col gap-1">{children}</div>
			{actions && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{actions}</div>}
		</div>
	);
}

const adminBackLinkClassName =
	"text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 text-meta mb-1.5 inline-flex items-center gap-1 self-start rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2";

function AdminBackLink({
	className,
	children,
	...props
}: Omit<LinkComponentProps<"a">, "children"> & { children: React.ReactNode }) {
	return (
		<Link className={cn(adminBackLinkClassName, className)} {...props}>
			<ArrowLeftIcon className="size-3" />
			{children}
		</Link>
	);
}

function AdminBackButton({ className, children, ...props }: React.ComponentProps<"button">) {
	return (
		<button type="button" className={cn(adminBackLinkClassName, className)} {...props}>
			<ArrowLeftIcon className="size-3" />
			{children}
		</button>
	);
}

interface AdminSectionProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
	title: React.ReactNode;
	description?: React.ReactNode;
	actions?: React.ReactNode;
}

function AdminSection({ className, title, description, actions, children, ...props }: AdminSectionProps) {
	return (
		<section className={cn("flex flex-col gap-3", className)} {...props}>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1">
					<Typography variant="subtitle4">{title}</Typography>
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
	hint?: React.ReactNode;
	htmlFor?: string;
	optional?: boolean;
	children: React.ReactNode;
	className?: string;
}

function AdminFieldRow({ label, hint, htmlFor, optional, children, className }: AdminFieldRowProps) {
	return (
		<div
			className={cn(
				"grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-start md:gap-8",
				className,
			)}
		>
			<div className="min-w-0">
				<Label htmlFor={htmlFor}>
					{label}
					{optional && <span className="text-muted-foreground font-normal">(Opsional)</span>}
				</Label>
				{hint && (
					<Typography variant="caption" className="mt-1">
						{hint}
					</Typography>
				)}
			</div>
			<div className="min-w-0">{children}</div>
		</div>
	);
}

function AdminFormShell({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("flex w-full max-w-220 flex-col gap-4", className)} {...props} />;
}

function AdminInfoListSkeleton({ labels }: { labels: string[] }) {
	return (
		<div className="bg-card text-meta flex flex-col gap-2 rounded-lg border p-3">
			{labels.map((label) => (
				<div key={label} className="flex items-center justify-between">
					<span className="text-muted-foreground">{label}</span>
					<Skeleton className="h-3 w-20" />
				</div>
			))}
		</div>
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
