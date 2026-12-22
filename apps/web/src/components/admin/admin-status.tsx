import { Badge } from "@/components/ui/badge";
import { statusLabels } from "./admin-status-labels";
import type { AdminStatusKey, AdminStatusTone } from "./admin-status-labels";

const statusVariants = {
	positive: "success",
	warning: "warning",
	danger: "danger",
	neutral: "secondary",
} as const satisfies Record<AdminStatusTone, string>;

interface AdminStatusProps {
	tone: AdminStatusTone;
	children: React.ReactNode;
}

export function AdminStatus({ tone, children }: AdminStatusProps) {
	return <Badge variant={statusVariants[tone]}>{children}</Badge>;
}

export function AdminStatusLabel({ status }: { status: AdminStatusKey }) {
	const { label, tone } = statusLabels[status];
	return <AdminStatus tone={tone}>{label}</AdminStatus>;
}

interface AdminChipProps {
	children: React.ReactNode;
	icon?: React.ReactNode;
	tone?: "neutral" | "accent";
}

export function AdminChip({ children, icon, tone = "neutral" }: AdminChipProps) {
	return (
		<Badge variant={tone === "accent" ? "info" : "secondary"}>
			{icon}
			{children}
		</Badge>
	);
}

/**
 * The expected/default value of a column. Rendered as plain muted text so filled
 * pills stay reserved for values that actually need the eye: exceptions and states.
 */
export function AdminMeta({ children }: { children: React.ReactNode }) {
	return <span className="text-muted-foreground text-meta">{children}</span>;
}
