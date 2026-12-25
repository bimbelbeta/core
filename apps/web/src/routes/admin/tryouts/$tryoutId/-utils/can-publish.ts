/** A student cannot finish a tryout that has no subtests, or a subtest that has no questions. */
export function canPublish(subtests: { questionCount: number }[]) {
	return subtests.length > 0 && subtests.every((subtest) => subtest.questionCount > 0);
}
