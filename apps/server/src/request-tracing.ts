import type { Context } from "@bimbelbeta/api/context";
import { trace } from "@opentelemetry/api";
import type { Span } from "@opentelemetry/api";
import { type } from "arktype";

const ATTRIBUTE_BY_INPUT_KEY = new Map([
	["tryoutId", "tryout.id"],
	["attemptId", "attempt.id"],
	["subtestId", "subtest.id"],
	["questionId", "question.id"],
	["orderId", "order.id"],
	["order_id", "order.id"],
	["codeId", "referral_code.id"],
	["accessCodeId", "access_code.id"],
	// `user.id` is the caller. This is the user an admin acts on.
	["userId", "target_user.id"],
]);

/** What a plain `id` input refers to, by the route segment in front of it, as in `/tryouts/{id}/ranking`. */
const ATTRIBUTE_BY_ROUTE_SEGMENT = new Map([
	["tryouts", "tryout.id"],
	["subtests", "subtest.id"],
	["questions", "question.id"],
]);

const StartedAttempt = type({ id: "number", tryoutId: "number", attemptNumber: "number" });
const WithAttempt = type({ attempt: { id: "number" } });

type ProcedureCall<Output> = {
	input: unknown;
	path: readonly string[];
	context: Context;
	procedure: { "~orpc": { route: { path?: string } } };
	next: () => Promise<Output>;
};

/**
 * Records who made a procedure call and what it was about on its `call_procedure` span, so traces can be searched by
 * email, tryout, attempt, and so on. Only ids are taken from the input, never answers or access codes.
 */
export async function traceProcedure<Output>({ input, path, context, procedure, next }: ProcedureCall<Output>) {
	const span = trace.getActiveSpan();
	if (!span) return next();

	span.setAttribute("rpc.method", path.join("."));
	const user = context.session?.user;
	if (user) span.setAttributes({ "user.id": user.id, "user.email": user.email, "user.role": user.role });
	recordInputIds(span, input, procedure["~orpc"].route.path);

	const output = await next();
	const attemptId = getAttemptId(output);
	if (attemptId !== undefined) span.setAttribute("attempt.id", attemptId);
	return output;
}

function recordInputIds(span: Span, input: unknown, routePath = "") {
	if (typeof input !== "object" || input === null) return;
	const segment = /([\w-]+)\/\{id\}/.exec(routePath)?.[1] ?? "";
	for (const [key, value] of Object.entries(input)) {
		const attribute = key === "id" ? ATTRIBUTE_BY_ROUTE_SEGMENT.get(segment) : ATTRIBUTE_BY_INPUT_KEY.get(key);
		if (attribute && (typeof value === "number" || typeof value === "string")) span.setAttribute(attribute, value);
	}
}

/** Starting or opening a tryout takes only the tryout's id, so the attempt is known once the call returns. */
function getAttemptId(output: unknown) {
	if (StartedAttempt.allows(output)) return output.id;
	if (WithAttempt.allows(output)) return output.attempt.id;
	return undefined;
}
