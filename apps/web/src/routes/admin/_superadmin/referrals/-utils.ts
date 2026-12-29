import type { AdminStatusKey } from "@/components/admin/admin-status-labels";
import { formatDateMedium, formatDateTime } from "@/lib/format-date";

export function formatDate(date: Date | string | null | undefined) {
	if (!date) return "-";
	return formatDateMedium(new Date(date));
}

export function formatTimestamp(date: Date | string | null | undefined) {
	if (!date) return "-";
	return formatDateTime(new Date(date));
}

export const REFERRAL_STATUSES = ["aktif", "nonaktif", "kedaluwarsa", "kuota_habis"] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const REFERRAL_STATUS_FILTERS = [
	{ value: "aktif", status: "active" },
	{ value: "nonaktif", status: "inactive" },
	{ value: "kedaluwarsa", status: "expired" },
	{ value: "kuota_habis", status: "quotaExhausted" },
] as const satisfies readonly { value: ReferralStatus; status: AdminStatusKey }[];

export function referralStatus(
	code: { status: boolean; validUntil: Date | string | null; usageCount: number; maxUsages: number | null },
	now: number,
): AdminStatusKey {
	if (!code.status) return "inactive";
	if (code.validUntil && new Date(code.validUntil).getTime() < now) return "expired";
	if (code.maxUsages !== null && code.usageCount >= code.maxUsages) return "quotaExhausted";
	return "active";
}
