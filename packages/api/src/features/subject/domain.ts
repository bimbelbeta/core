export function validateGradeLevel(category: string, gradeLevel: number): { valid: boolean; message?: string } {
	if (category === "utbk") {
		return {
			valid: false,
			message: "UTBK tidak boleh memiliki gradeLevel",
		};
	}

	const validGradeRange: Record<string, [number, number]> = {
		sd: [1, 6],
		smp: [7, 9],
		sma: [10, 12],
	};

	const range = validGradeRange[category];
	if (!range) {
		return {
			valid: false,
			message: `Kategori ${category} tidak valid`,
		};
	}

	const [min, max] = range;
	if (gradeLevel < min || gradeLevel > max) {
		return {
			valid: false,
			message: `GradeLevel harus antara ${min} dan ${max} untuk kategori ${category.toUpperCase()}`,
		};
	}

	return { valid: true };
}

const IGNORED_NAME_WORDS = new Set(["dan", "dalam", "sd", "smp", "sma", "utbk"]);

function nameWords(name: string) {
	return new Set(
		name
			.toLowerCase()
			.split(/[^\p{L}\p{N}]+/u)
			.filter((word) => word && !IGNORED_NAME_WORDS.has(word)),
	);
}

/**
 * TL;DR: subtests have no link to a class in the database, so the class is found by name. The class whose name shares
 * all its words with the subtest wins; two equally good classes mean no match, because a wrong class is worse than none.
 */
export function matchSubjectByName<TSubject extends { name: string; shortName: string }>(
	name: string,
	subjects: TSubject[],
): TSubject | undefined {
	const target = nameWords(name);
	if (target.size === 0) return undefined;
	const scored = subjects.map((subject) => {
		const sizes = [subject.name, subject.shortName].flatMap((label) => {
			const words = nameWords(label);
			if (words.size === 0 || !(words.isSubsetOf(target) || target.isSubsetOf(words))) return [];
			return [Math.abs(words.size - target.size)];
		});
		return { subject, distance: Math.min(...sizes) };
	});
	const closest = Math.min(...scored.map((entry) => entry.distance));
	const matches = scored.filter((entry) => entry.distance === closest);
	return Number.isFinite(closest) && matches.length === 1 ? matches[0]?.subject : undefined;
}
