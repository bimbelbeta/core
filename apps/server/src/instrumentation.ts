import { context, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { ORPCInstrumentation } from "@orpc/otel";
import pg from "pg";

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

let provider: TracerProvider | undefined;

// Without an endpoint, as in local development and tests, every span below is a no-op.
if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
	context.setGlobalContextManager(new AsyncLocalStorageContextManager());
	provider = new TracerProvider({
		resource: resourceFromAttributes({ "service.name": "api" }),
		spanProcessors: [new BatchSpanProcessor({ exporter: new OTLPTraceExporter() })],
	});
	trace.setGlobalTracerProvider(provider);
	new ORPCInstrumentation().enable();
	// Leave `ignoreConnectSpans` off: it drops the request context while a query waits for a pool connection,
	// so under load queries end up in another request's trace.
	new BundledPgInstrumentation({ requireParentSpan: true });
}

export async function shutdownTracing() {
	await provider?.shutdown();
}

export const tracer = trace.getTracer("server");
