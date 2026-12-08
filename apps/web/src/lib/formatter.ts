const rupiahFormatter = new Intl.NumberFormat("id-ID", {
	style: "currency",
	currency: "IDR",
	maximumFractionDigits: 0,
});

const countFormatter = new Intl.NumberFormat("id-ID");

export function formatRupiah(value: number | string) {
	const num = typeof value === "string" ? Number.parseFloat(value) : value;
	return rupiahFormatter.format(num).replace(/\s/g, "");
}

export function formatCount(value: number) {
	return countFormatter.format(value);
}

export function gradeLabel(category: string, gradeLevel: number | null) {
	if (category === "utbk") return "SMA Kelas 12";
	return gradeLevel === null ? "-" : `${category.toUpperCase()} Kelas ${gradeLevel}`;
}

export function getInitials(name: string) {
	return name
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0])
		.join("")
		.toUpperCase();
}
