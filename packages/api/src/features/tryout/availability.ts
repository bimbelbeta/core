export function availabilityOf(window: { startsAt: Date | null; endsAt: Date | null }, now: Date) {
	if (window.startsAt && window.startsAt > now) return "upcoming";
	if (window.endsAt && window.endsAt < now) return "expired";
	return "open";
}
