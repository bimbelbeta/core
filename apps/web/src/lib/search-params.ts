const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseOptionalString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

export function parseOptionalEmail(value: unknown): string | undefined {
	return typeof value === "string" && EMAIL_PATTERN.test(value) ? value : undefined;
}

export function parseOptionalBoolean(value: unknown): boolean | undefined {
	return typeof value === "boolean" ? value : undefined;
}

export function parseOptionalNumber(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function parseOptionalPositiveInt(value: unknown): number | undefined {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : undefined;
}

export function parseOptionalEnum<T extends string>(values: readonly T[], value: unknown): T | undefined {
	if (typeof value !== "string") return undefined;
	return values.find((item) => item === value);
}

export interface PaginationSearch {
	after?: string;
	before?: string;
	limit?: number;
}

export function parsePaginationSearch(search: Record<string, unknown>): PaginationSearch {
	return {
		after: parseOptionalString(search.after),
		before: parseOptionalString(search.before),
		limit: parseOptionalPositiveInt(search.limit),
	};
}
