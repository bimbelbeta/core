// Pure search-param guards so TanStack Router's eager validateSearch hooks never pull arktype into the entry bundle.

const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function optionalString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

export function optionalNumber(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function optionalPositiveInt(value: unknown): number | undefined {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : undefined;
}

export function optionalBoolean(value: unknown): boolean | undefined {
	return typeof value === "boolean" ? value : undefined;
}

export function optionalEmail(value: unknown): string | undefined {
	return typeof value === "string" && SIMPLE_EMAIL_PATTERN.test(value) ? value : undefined;
}

function isOneOf<const T extends string>(values: readonly T[], value: unknown): value is T {
	return typeof value === "string" && values.some((item) => item === value);
}

export function optionalOneOf<const T extends string>(values: readonly T[], value: unknown): T | undefined {
	return isOneOf(values, value) ? value : undefined;
}

export type PaginationSearch = {
	after?: string;
	before?: string;
	limit?: number;
};

export function parsePaginationSearch(search: Record<string, unknown>): PaginationSearch {
	return {
		after: optionalString(search.after),
		before: optionalString(search.before),
		limit: optionalPositiveInt(search.limit),
	};
}
