export type AdminStatusTone = "positive" | "warning" | "danger" | "neutral";

export const statusLabels = {
	draft: { label: "Draf", tone: "warning" },
	published: { label: "Terbit", tone: "positive" },
	archived: { label: "Arsip", tone: "neutral" },
	active: { label: "Aktif", tone: "positive" },
	inactive: { label: "Nonaktif", tone: "neutral" },
	expired: { label: "Kedaluwarsa", tone: "danger" },
	quotaExhausted: { label: "Kuota habis", tone: "warning" },
} as const satisfies Record<string, { label: string; tone: AdminStatusTone }>;

export type AdminStatusKey = keyof typeof statusLabels;

export function adminStatusLabel(status: AdminStatusKey) {
	return statusLabels[status].label;
}
