import { MemoryRatelimiter } from "@orpc/experimental-ratelimit/memory";
import { type } from "arktype";
import { log } from "./logger";

const MAX_BODY_BYTES = 2 * 1024;
const MAX_IP_LENGTH = 64;
const ROUTE_PATTERN = /^\/[A-Za-z0-9/_$.-]*$/;

const WebVital = type({
	name: "'CLS' | 'LCP' | 'INP' | 'TTFB'",
	value: "0 <= number <= 3600000",
	rating: "'good' | 'needs-improvement' | 'poor'",
	route: "string <= 200",
});

// Each page load emits at most 4 metrics; cap per IP to absorb floods without dropping normal navigation.
const ratelimiter = new MemoryRatelimiter({ maxRequests: 60, window: 60 * 1000 });

function getClientIp(request: Request): string {
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",", 1)[0]?.trim();
		if (first) return first.slice(0, MAX_IP_LENGTH);
	}
	const realIp = request.headers.get("x-real-ip")?.trim();
	if (realIp) return realIp.slice(0, MAX_IP_LENGTH);
	return "unknown";
}

function parseWebVital(body: string) {
	try {
		const parsed = WebVital(JSON.parse(body));
		if (parsed instanceof type.errors || !ROUTE_PATTERN.test(parsed.route)) return undefined;
		return parsed;
	} catch {
		return undefined;
	}
}

/** Records a browser Web Vital metric as structured JSON so Grafana/Loki can aggregate it by route. */
export async function receiveWebVital(request: Request) {
	const { success } = await ratelimiter.limit(`web-vitals:${getClientIp(request)}`);
	if (!success) return new Response(null, { status: 429 });

	const contentLength = request.headers.get("content-length");
	if (contentLength !== null && Number(contentLength) > MAX_BODY_BYTES) {
		return new Response(null, { status: 413 });
	}
	const rawBody = await request.text().catch(() => "");
	if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
		return new Response(null, { status: 413 });
	}

	const metric = parseWebVital(rawBody);
	if (!metric) return new Response(null, { status: 400 });

	const { name, value, rating, route } = metric;
	log("info", "web_vital", { name, value, rating, route });
	return new Response(null, { status: 204 });
}
