/**
 * Filters out entries with `undefined` values from an object.
 * Returned object omits undefined keys rather than preserving them as `undefined`.
 */
export function pickDefined<T extends Record<string, unknown>>(input: T): Partial<T> {
	const result: Partial<T> = {};
	for (const key in input) {
		if (Object.hasOwn(input, key) && input[key] !== undefined) {
			result[key] = input[key];
		}
	}
	return result;
}

export function escapeLikePattern(value: string): string {
	return value.replaceAll(/[%_\\]/g, (char) => `\\${char}`);
}
