import { trace } from "@opentelemetry/api";

/** Writes one JSON line. Inside a span it carries the trace id, which links the line to its trace in Grafana. */
export function log(level: "info" | "warn" | "error", message: string, fields: Record<string, unknown> = {}) {
	const traceId = trace.getActiveSpan()?.spanContext().traceId;
	console[level](JSON.stringify({ level, message, ...fields, ...(traceId === undefined ? null : { traceId }) }));
}
