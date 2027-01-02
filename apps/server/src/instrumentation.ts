import { context, createTraceState, isSpanContextValid, propagation, trace, TraceFlags } from "@opentelemetry/api";
import type { Context, TextMapGetter, TextMapPropagator, TextMapSetter } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { ORPCInstrumentation } from "@orpc/otel";
import pg from "pg";

const TRACEPARENT_PATTERN = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})(?:-.*)?$/;
const W3C_TRACE_FIELDS = ["traceparent", "tracestate"];

function getHeaderValue(value: unknown): string | undefined {
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : undefined;
	return undefined;
}

function parseTraceParent(raw: string) {
	const trimmed = raw.trim();
	const match = TRACEPARENT_PATTERN.exec(trimmed);
	if (!match) return undefined;
	const [, version, traceId, spanId, flagsHex] = match;
	// W3C Trace Context forbids version ff and trailing fields on version 00.
	if (!version || version === "ff" || !traceId || !spanId || !flagsHex) return undefined;
	if (version === "00" && trimmed.length !== 55) return undefined;
	const spanContext = {
		traceId,
		spanId,
		traceFlags: Number.parseInt(flagsHex, 16) & TraceFlags.SAMPLED,
		isRemote: true,
	};
	return isSpanContextValid(spanContext) ? spanContext : undefined;
}

const w3cTraceContextPropagator: TextMapPropagator = {
	fields: () => W3C_TRACE_FIELDS,
	extract(activeContext: Context, carrier: unknown, getter: TextMapGetter) {
		const rawParent = getHeaderValue(getter.get(carrier, "traceparent"));
		if (!rawParent) return activeContext;
		const spanContext = parseTraceParent(rawParent);
		if (!spanContext) return activeContext;

		const rawState = getter.get(carrier, "tracestate");
		const stateValue = Array.isArray(rawState) ? rawState.join(",") : typeof rawState === "string" ? rawState : "";
		if (stateValue) {
			try {
				return trace.setSpanContext(activeContext, { ...spanContext, traceState: createTraceState(stateValue) });
			} catch {
				// Ignore malformed tracestate rather than dropping a valid traceparent.
			}
		}
		return trace.setSpanContext(activeContext, spanContext);
	},
	inject(activeContext: Context, carrier: unknown, setter: TextMapSetter) {
		const spanContext = trace.getSpanContext(activeContext);
		if (!spanContext || !isSpanContextValid(spanContext)) return;
		const flags = (spanContext.traceFlags & TraceFlags.SAMPLED).toString(16).padStart(2, "0");
		setter.set(carrier, "traceparent", `00-${spanContext.traceId}-${spanContext.spanId}-${flags}`);
		const serializedState = spanContext.traceState?.serialize();
		if (serializedState) setter.set(carrier, "tracestate", serializedState);
	},
};

propagation.setGlobalPropagator(w3cTraceContextPropagator);

/** Patches `pg` directly: OpenTelemetry's module hooks never fire inside a compiled binary. */
class BundledPgInstrumentation extends PgInstrumentation {
	protected override init() {
		const definitions = super.init();
		for (const { name, patch } of definitions) {
			if (name === "pg") patch?.({ Client: pg.Client });
			if (name === "pg-pool") patch?.(pg.Pool);
		}
		return definitions;
	}
}

// Without an endpoint, as in local development and tests, every span below is a no-op.
if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
	context.setGlobalContextManager(new AsyncLocalStorageContextManager());
	const provider = new TracerProvider({
		resource: resourceFromAttributes({
			"service.name": "api",
			"service.version": process.env.APP_VERSION ?? "unknown",
			"deployment.environment.name": process.env.NODE_ENV ?? "development",
		}),
		spanProcessors: [new BatchSpanProcessor({ exporter: new OTLPTraceExporter() })],
	});
	trace.setGlobalTracerProvider(provider);
	new ORPCInstrumentation().enable();
	// Leave `ignoreConnectSpans` off: it drops the request context while a query waits for a pool connection,
	// so under load queries end up in another request's trace.
	new BundledPgInstrumentation({ requireParentSpan: true });

	process.once("SIGTERM", () => {
		void provider.shutdown().finally(() => process.exit(0));
	});
}

export const tracer = trace.getTracer("server");
