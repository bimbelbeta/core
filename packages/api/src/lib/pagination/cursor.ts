import type { PageInfo, PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { DomainError } from "@/lib/domain-error";

export function encodeCursor(cursor: string): string {
	return Buffer.from(cursor).toString("base64url");
}

export function decodeCursor(encoded: string): string {
	return Buffer.from(encoded, "base64url").toString("utf8");
}

export function createIdCursor(id: number): string {
	return encodeCursor(id.toString());
}

export function parseIdCursor(cursor: string): number {
	const decoded = decodeCursor(cursor);
	if (!/^-?\d+$/.test(decoded)) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	const id = Number.parseInt(decoded, 10);
	if (!Number.isSafeInteger(id)) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	return id;
}

export function createDateIdCursor(date: Date | null, id: number): string {
	return encodeCursor(`${date ? date.getTime() : ""}:${id}`);
}

export function parseDateIdCursor(cursor: string): { date: Date | null; id: number } {
	const decoded = decodeCursor(cursor);
	const match = /^(-?\d+)?:(-?\d+)$/.exec(decoded);
	const rawId = match?.[2];
	if (!match || rawId === undefined) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	let date: Date | null = null;
	if (match[1] !== undefined) {
		const timestamp = Number(match[1]);
		if (!Number.isSafeInteger(timestamp)) {
			throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
		}
		date = new Date(timestamp);
		if (Number.isNaN(date.getTime())) {
			throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
		}
	}
	const id = Number.parseInt(rawId, 10);
	if (!Number.isSafeInteger(id)) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	return { date, id };
}

export function createDateStringIdCursor(date: Date, id: string): string {
	return encodeCursor(JSON.stringify([date.getTime(), id]));
}

export function parseDateStringIdCursor(cursor: string): { date: Date; id: string } {
	let parsed: unknown;
	try {
		parsed = JSON.parse(decodeCursor(cursor));
	} catch {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}

	if (
		!Array.isArray(parsed) ||
		parsed.length !== 2 ||
		typeof parsed[0] !== "number" ||
		!Number.isFinite(parsed[0]) ||
		typeof parsed[1] !== "string" ||
		parsed[1].length === 0
	) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}

	const date = new Date(parsed[0]);
	if (Number.isNaN(date.getTime())) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}

	return { date, id: parsed[1] };
}

export function createOrderIdCursor(order: number, id: number): string {
	return encodeCursor(`${order}:${id}`);
}

export function parseOrderIdCursor(cursor: string): { order: number; id: number } {
	const match = /^(-?\d+):(-?\d+)$/.exec(decodeCursor(cursor));
	if (!match?.[1] || !match[2]) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	const order = Number.parseInt(match[1], 10);
	const id = Number.parseInt(match[2], 10);
	if (!Number.isSafeInteger(order) || !Number.isSafeInteger(id)) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	return { order, id };
}

export type RankingCursor = {
	score: string;
	completedAt: Date | null;
	id: number;
};

export function createRankingCursor(score: string | number, completedAt: Date | null, id: number): string {
	return encodeCursor(`${score}:${completedAt ? completedAt.getTime() : ""}:${id}`);
}

export function parseRankingCursor(cursor: string): RankingCursor {
	const match = /^(-?\d+(?:\.\d+)?):(-?\d+)?:(-?\d+)$/.exec(decodeCursor(cursor));
	if (!match?.[1] || !match[3]) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	if (!Number.isFinite(Number(match[1]))) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	const completedAt = match[2] !== undefined ? new Date(Number(match[2])) : null;
	if (completedAt !== null && Number.isNaN(completedAt.getTime())) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	const id = Number.parseInt(match[3], 10);
	if (!Number.isSafeInteger(id)) {
		throw new DomainError("BAD_REQUEST", "Kursor tidak valid");
	}
	return { score: match[1], completedAt, id };
}
export type PageInput = typeof PaginationInputSchema.infer;

export function decodePageInput(input: PageInput | undefined, defaultLimit = 20, maxLimit = 100) {
	const cursor = input?.after ?? input?.before;
	return {
		limit: Math.max(1, Math.min(input?.limit ?? defaultLimit, maxLimit)),
		backward: !!input?.before,
		cursor,
		hasCursor: !!cursor,
	};
}

export function decodeIdPage(input: PageInput | undefined, defaultLimit = 20, maxLimit = 100) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit, maxLimit);
	return { limit, backward, cursorId: cursor ? parseIdCursor(cursor) : undefined, hasCursor };
}

export function decodeStringIdPage(input: PageInput | undefined, defaultLimit = 20) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit);
	return { limit, backward, cursorId: cursor ? decodeCursor(cursor) : undefined, hasCursor };
}

export function decodeDateIdPage(input: PageInput | undefined, defaultLimit = 20) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit);
	return { limit, backward, cursorDateId: cursor ? parseDateIdCursor(cursor) : undefined, hasCursor };
}

export function decodeDateStringIdPage(input: PageInput | undefined, defaultLimit = 20) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit);
	return { limit, backward, cursorDateStringId: cursor ? parseDateStringIdCursor(cursor) : undefined, hasCursor };
}
export function decodeOrderIdPage(input: PageInput | undefined, defaultLimit = 20) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit);
	return { limit, backward, cursorOrderId: cursor ? parseOrderIdCursor(cursor) : undefined, hasCursor };
}

export function decodeRankingPage(input: PageInput | undefined, defaultLimit = 20) {
	const { limit, backward, cursor, hasCursor } = decodePageInput(input, defaultLimit);
	return { limit, backward, cursorRanking: cursor ? parseRankingCursor(cursor) : undefined, hasCursor };
}

export type IdCursorPageInfo = Omit<PageInfo, "totalCount">;

/**
 * Applies the standard cursor pagination post-processing: slices the extra
 * sentinel item, reverses backward results, and builds the pageInfo object.
 * Callers must fetch `limit + 1` rows to enable hasExtra detection.
 */
function buildCursorPage<T>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
	cursorOf: (row: T) => string,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	const hasExtra = rows.length > limit;
	const items = hasExtra ? rows.slice(0, limit) : rows;
	const ordered = isBackward ? items.slice().reverse() : items;

	const firstItem = ordered[0];
	const lastItem = ordered.at(-1);

	return {
		items: ordered,
		pageInfo: {
			hasNextPage: isBackward ? hasCursor : hasExtra,
			hasPreviousPage: isBackward ? hasExtra : hasCursor,
			startCursor: firstItem ? cursorOf(firstItem) : null,
			endCursor: lastItem ? cursorOf(lastItem) : null,
		},
	};
}

export function buildIdCursorPage<T extends { id: number }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) => createIdCursor(row.id));
}

export function buildDateIdCursorPage<T extends { startsAt: Date | null; id: number }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) => createDateIdCursor(row.startsAt, row.id));
}

export function buildDateStringIdCursorPage<T extends { createdAt: Date; id: string }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) => createDateStringIdCursor(row.createdAt, row.id));
}
export function buildOrderIdCursorPage<T extends { order: number; id: number }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) => createOrderIdCursor(row.order, row.id));
}

export function buildRankingCursorPage<T extends { score: string | number; completedAt: Date | null; id: number }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo } {
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) =>
		createRankingCursor(row.score, row.completedAt, row.id),
	);
}

/**
 * Like buildIdCursorPage but for tables with string primary keys (e.g. better-auth users).
 */
export function buildStringIdCursorPage<T extends { id: string }>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
): { items: T[]; pageInfo: IdCursorPageInfo };
export function buildStringIdCursorPage<T, K extends keyof T>(
	rows: T[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
	key: K,
): { items: T[]; pageInfo: IdCursorPageInfo };
export function buildStringIdCursorPage(
	rows: Record<string, unknown>[],
	limit: number,
	isBackward: boolean,
	hasCursor: boolean,
	key?: string,
): { items: Record<string, unknown>[]; pageInfo: IdCursorPageInfo } {
	const cursorKey = key ?? "id";
	return buildCursorPage(rows, limit, isBackward, hasCursor, (row) => encodeCursor(String(row[cursorKey])));
}
