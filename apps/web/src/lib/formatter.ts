const rupiahFormatter = new Intl.NumberFormat("id-ID", {
	style: "currency",
	currency: "IDR",
	maximumFractionDigits: 0,
});

const countFormatter = new Intl.NumberFormat("id-ID");
const scoreFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function formatRupiah(value: number | string) {
	const amount = typeof value === "string" ? Number.parseFloat(value) : value;
	if (!Number.isFinite(amount)) return "Rp0";
	return rupiahFormatter.format(amount).replaceAll(/\s/g, "");
}

export function formatCount(value: number) {
	if (!Number.isFinite(value)) return "0";
	return countFormatter.format(value);
}

export function formatScore(value: number) {
	if (!Number.isFinite(value)) return "0";
	return scoreFormatter.format(value);
}

export function gradeLabel(category: string, gradeLevel: number | null) {
	if (category === "utbk") return "SMA Kelas 12";
	return gradeLevel === null ? "-" : `${category.toUpperCase()} Kelas ${gradeLevel}`;
}

export function getInitials(name: string) {
	return name
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => Array.from(part)[0] ?? "")
		.join("")
		.toUpperCase();
}
