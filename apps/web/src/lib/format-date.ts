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

/** For periods that include their last day. */
export function localEndOfDayFromISO(isoDate: string): Date {
	return new Date(`${isoDate}T23:59:59`);
}

const relativeTimeFormatter = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });

/** Counts calendar days, so an evening attempt already reads "kemarin" the next morning. */
export function formatDaysAgo(date: Date): string {
	const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
	if (days < 60) return relativeTimeFormatter.format(-days, "day");
	if (days < 365) return relativeTimeFormatter.format(-Math.floor(days / 30), "month");
	return relativeTimeFormatter.format(-Math.floor(days / 365), "year");
}
