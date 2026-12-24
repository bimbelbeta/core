let offsetMs = 0;

/** Device clocks can be minutes off, so deadlines are compared against the time the API last reported. */
export function getServerNow() {
	return Date.now() + offsetMs;
}

export function syncServerClock(headers: Headers) {
	const serverTime = Number(headers.get("x-server-time"));
	if (serverTime > 0) offsetMs = serverTime - Date.now();
}
