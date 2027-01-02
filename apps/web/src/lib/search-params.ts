const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseOptionalString(rawValue: unknown): string | undefined {
	return typeof rawValue === "string" ? rawValue : undefined;
}

export function parseOptionalEmail(rawValue: unknown): string | undefined {
	return typeof rawValue === "string" && EMAIL_PATTERN.test(rawValue) ? rawValue : undefined;
}

export function parseOptionalBoolean(rawValue: unknown): boolean | undefined {
	return typeof rawValue === "boolean" ? rawValue : undefined;
}

export function parseOptionalNumber(rawValue: unknown): number | undefined {
	return typeof rawValue === "number" && Number.isFinite(rawValue) ? rawValue : undefined;
}

export function parseOptionalPositiveInt(rawValue: unknown): number | undefined {
	return typeof rawValue === "number" && Number.isInteger(rawValue) && rawValue >= 1 ? rawValue : undefined;
}

export function parseOptionalEnum<T extends string>(allowedValues: readonly T[], rawValue: unknown): T | undefined {
	if (typeof rawValue !== "string") return undefined;
	return allowedValues.find((allowedValue) => allowedValue === rawValue);
}

export interface PaginationSearchParams {
	after?: string;
	before?: string;
	limit?: number;
}

export function parsePaginationSearch(rawSearch: Record<string, unknown>): PaginationSearchParams {
	return {
		after: parseOptionalString(rawSearch.after),
		before: parseOptionalString(rawSearch.before),
		limit: parseOptionalPositiveInt(rawSearch.limit),
	};
}
