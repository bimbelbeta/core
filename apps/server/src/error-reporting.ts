import type { Context } from "@bimbelbeta/api/context";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import { log } from "./logger";

const QUIET_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;
const WEBHOOK_TIMEOUT_MS = 5000;
const MAX_CAUSE_DEPTH = 5;
const MAX_TITLE_LENGTH = 256;
const MAX_MESSAGE_LENGTH = 500;
const MAX_DESCRIPTION_LENGTH = 3900;
const MAX_NAMED_USERS = 20;
const MAX_INCIDENTS = 1000;

type AffectedUser = Pick<NonNullable<Context["session"]>["user"], "id" | "name" | "username">;
type Incident = { occurrences: number; lastSeenAt: number; userIds: Set<string> };

// The API runs as a single process, so counting in memory is enough, and it still works when Postgres is down.
const incidents = new Map<string, Incident>();

/**
 * Logs an unexpected server error and tells the maintainers' Discord channel about it.
 *
 * A repeated error posts again on its 10th, 100th, 1000th, … occurrence, after a quiet week, and the first time it hits
 * each of the first 20 users. Discord gets the user's name and username so staff can help them in person, but never
 * request data: only `source`, error names, messages without query parameters, and stack frames.
 *
 * @param source Where it happened, such as `tryout.find`. Must not contain user data.
 */
export function reportError(source: string, error: unknown, user?: AffectedUser, fields: Record<string, unknown> = {}) {
	const span = trace.getActiveSpan();
	span?.setStatus({ code: SpanStatusCode.ERROR });
	const traceId = span?.spanContext().traceId;

	const chain = getCauseChain(error);
	const root = chain.at(-1);
	const frames = root ? getStackFrames(root) : [];
	log("error", source, {
		...fields,
		errors: chain.map((item) => formatError(item)),
		frames,
	});

	const webhookUrl = process.env.DISCORD_ERROR_WEBHOOK_URL;
	if (!webhookUrl) return;

	const fingerprint = [
		source,
		root?.name,
		...frames.slice(0, 3).map((frame) => frame.replace(/:\d+:\d+\)?$/, "")),
	].join("\n");
	const { occurrences, isNewUser } = countOccurrence(fingerprint, user?.id);
	if (!isNewUser && !Number.isInteger(Math.log10(occurrences))) return;

	const summary = chain
		.map((item) => formatError(item, MAX_MESSAGE_LENGTH))
		.reverse()
		.join("\nIn: ");
	void postToDiscord(webhookUrl, {
		content: occurrences === 1 ? "Error baru di server" : `Error server sudah terjadi ${occurrences} kali`,
		title: source,
		description: [
			...(traceId ? [`Trace: ${traceId}`] : []),
			...(user ? [`Pengguna: ${formatUser(user)}`] : []),
			summary || "Tidak ada detail error",
			...frames,
		].join("\n"),
	});
}

export function serializeError(error: unknown) {
	const chain = getCauseChain(error);
	const root = chain.at(-1);
	return {
		errors: chain.map((item) => formatError(item)),
		frames: root ? getStackFrames(root) : [],
	};
}

function pruneIncidents(now: number) {
	for (const [key, entry] of incidents) {
		if (now - entry.lastSeenAt >= QUIET_PERIOD_MS) {
			incidents.delete(key);
		} else {
			break;
		}
	}
	while (incidents.size >= MAX_INCIDENTS) {
		const oldestKey = incidents.keys().next().value;
		if (oldestKey === undefined) break;
		incidents.delete(oldestKey);
	}
}

function countOccurrence(fingerprint: string, userId: string | undefined) {
	const now = Date.now();
	const previous = incidents.get(fingerprint);
	const incident =
		previous !== undefined && now - previous.lastSeenAt < QUIET_PERIOD_MS
			? previous
			: { occurrences: 0, lastSeenAt: now, userIds: new Set<string>() };
	const isNewUser = userId !== undefined && !incident.userIds.has(userId) && incident.userIds.size < MAX_NAMED_USERS;
	if (isNewUser) incident.userIds.add(userId);
	incident.occurrences += 1;
	incident.lastSeenAt = now;
	incidents.delete(fingerprint);
	pruneIncidents(now);
	incidents.set(fingerprint, incident);
	return { occurrences: incident.occurrences, isNewUser };
}

function formatError(error: Error, maxMessageLength?: number) {
	const code = "code" in error && typeof error.code === "string" ? ` (${error.code})` : "";
	const cleaned = removeQueryParams(error.message);
	const message = maxMessageLength === undefined ? cleaned : cleaned.slice(0, maxMessageLength);
	return `${error.name}${code}: ${message}`;
}

function formatUser({ name, username }: AffectedUser) {
	return username ? `${name} (${username})` : name;
}

function getCauseChain(error: unknown) {
	const chain: Error[] = [];
	let current = error;
	while (current instanceof Error && chain.length < MAX_CAUSE_DEPTH) {
		chain.push(current);
		current = current.cause;
	}
	return chain;
}

function getStackFrames(error: Error) {
	return (error.stack ?? "").split("\n").filter((line) => /^\s+at /.test(line));
}

/** Drizzle appends the parameters of a failed query, such as emails and answers, to its message. */
function removeQueryParams(message: string) {
	const [query = message] = message.split("\nparams: ");
	return query;
}

async function postToDiscord(
	webhookUrl: string,
	{ content, title, description }: { content: string; title: string; description: string },
) {
	try {
		const response = await fetch(webhookUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				content,
				embeds: [
					{
						title: title.slice(0, MAX_TITLE_LENGTH),
						description: `\`\`\`\n${description.replaceAll("```", "'''").slice(0, MAX_DESCRIPTION_LENGTH)}\n\`\`\``,
						color: 0xe5_48_4d,
					},
				],
				allowed_mentions: { parse: [] },
			}),
			signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
		});
		if (!response.ok) log("error", "discord", { status: response.status });
	} catch (error) {
		// The error can carry the webhook URL, which is a secret.
		log("error", "discord", { error: error instanceof Error ? error.name : "unknown error" });
	}
}
