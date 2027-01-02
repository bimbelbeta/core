const PG_UNIQUE_VIOLATION_CODE = "23505";

function hasUniqueViolationCode(value: unknown): boolean {
	return typeof value === "object" && value !== null && "code" in value && value.code === PG_UNIQUE_VIOLATION_CODE;
}

export function isUniqueViolation(error: unknown): boolean {
	if (hasUniqueViolationCode(error)) return true;
	return typeof error === "object" && error !== null && "cause" in error && hasUniqueViolationCode(error.cause);
}
