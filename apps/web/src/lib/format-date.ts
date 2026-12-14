export function formatDateLong(date: Date): string {
	return date.toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
	});
}

export function formatDateMedium(date: Date): string {
	return date.toLocaleDateString("id-ID", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

export function formatDateTime(date: Date): string {
	return date.toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function localDateFromISO(isoDate: string): Date {
	return new Date(`${isoDate}T00:00:00`);
}
