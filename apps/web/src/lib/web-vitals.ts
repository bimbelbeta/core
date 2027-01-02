import { onCLS, onINP, onLCP, onTTFB } from "web-vitals";
import type { CLSMetric, INPMetric, LCPMetric, TTFBMetric } from "web-vitals";
import { getApiUrl } from "@/lib/api-url";

type WebVitalMetric = CLSMetric | LCPMetric | INPMetric | TTFBMetric;

const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMERIC_SEGMENT = /^\d+$/;
const LONG_TOKEN_SEGMENT = /^(?:[0-9a-f]{16,}|[A-Za-z0-9_-]{20,})$/i;
const MAX_ROUTE_LENGTH = 200;

let isInitialized = false;

function normalizeRoute(rawPath: string): string {
	const withoutQuery = rawPath.split(/[?#]/, 1)[0] ?? "/";
	const normalized = withoutQuery
		.split("/")
		.map((segment) =>
			UUID_SEGMENT.test(segment) || NUMERIC_SEGMENT.test(segment) || LONG_TOKEN_SEGMENT.test(segment) ? "$id" : segment,
		)
		.join("/");
	const withLeadingSlash = normalized.startsWith("/") ? normalized : `/${normalized}`;
	const withoutTrailingSlash = withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, "") : withLeadingSlash;
	return withoutTrailingSlash.slice(0, MAX_ROUTE_LENGTH);
}

function getMetricRoute(metric: WebVitalMetric): string {
	if (metric.navigationURL) {
		try {
			return normalizeRoute(new URL(metric.navigationURL, window.location.origin).pathname);
		} catch {
			// Fall back to the current pathname when navigationURL cannot be parsed.
		}
	}
	return normalizeRoute(window.location.pathname);
}

function sendMetric(metric: WebVitalMetric) {
	if (!Number.isFinite(metric.value) || metric.value < 0) return;

	const endpoint = `${getApiUrl()}/web-vitals`;
	// Plain text avoids CORS preflight failures for cross-origin sendBeacon requests.
	const payload = JSON.stringify({
		name: metric.name,
		value: metric.name === "CLS" ? Math.round(metric.value * 10_000) / 10_000 : Math.round(metric.value),
		rating: metric.rating,
		route: getMetricRoute(metric),
	});

	if (navigator.sendBeacon(endpoint, payload)) return;

	void fetch(endpoint, {
		method: "POST",
		body: payload,
		keepalive: true,
		headers: { "Content-Type": "text/plain;charset=UTF-8" },
	}).catch(() => undefined);
}

export function initWebVitals() {
	if (typeof window === "undefined" || isInitialized) return;
	isInitialized = true;

	onCLS(sendMetric);
	onLCP(sendMetric);
	onINP(sendMetric);
	onTTFB(sendMetric);
}
