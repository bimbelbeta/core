import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { Attributes, Span, SpanOptions } from "@opentelemetry/api";

const tracer = trace.getTracer("api");

function definedAttributes(attributes: Attributes): Attributes {
	const result: Attributes = {};
	for (const [key, value] of Object.entries(attributes)) {
		if (value !== undefined) result[key] = value;
	}
	return result;
}

export function setSpanAttributes(attributes: Attributes): void {
	const span = trace.getActiveSpan();
	if (!span) return;
	const defined = definedAttributes(attributes);
	if (Object.keys(defined).length > 0) span.setAttributes(defined);
}

export async function withSpan<T>(name: string, options: SpanOptions, run: (span: Span) => Promise<T>): Promise<T> {
	const spanOptions: SpanOptions = {
		...options,
		attributes: options.attributes ? definedAttributes(options.attributes) : undefined,
	};
	return tracer.startActiveSpan(name, spanOptions, async (span) => {
		try {
			return await run(span);
		} catch (error) {
			if (error instanceof Error) span.recordException(error);
			span.setStatus({ code: SpanStatusCode.ERROR });
			throw error;
		} finally {
			span.end();
		}
	});
}
