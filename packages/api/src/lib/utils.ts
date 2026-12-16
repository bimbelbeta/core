/**
 * Filters out entries with `undefined` values from an object.
 *
 * **Important**: `Object.fromEntries` silently drops keys whose value is `undefined`,
 * so the returned object may be missing keys entirely — unlike `Partial<T>` which
 * merely marks keys as optional. Callers should not rely on keys existing.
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
	return value.replace(/[%_\\]/g, (char) => `\\${char}`);
}
