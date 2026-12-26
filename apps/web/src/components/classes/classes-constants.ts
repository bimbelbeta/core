import { SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import type { ContentListItem } from "./classes-types";

const gradeRanges: Record<Exclude<SubjectCategory, "utbk">, [number, number]> = {
	sd: [1, 6],
	smp: [7, 9],
	sma: [10, 12],
};

export function isValidCategory(value: string): value is SubjectCategory {
	return SubjectCategorySchema.allows(value);
}

/** Returns a validation error message if gradeLevel is out of range, or null if valid. */
export function validateGradeLevel(category: Exclude<SubjectCategory, "utbk">, gradeLevel: number): string | null {
	const [min, max] = gradeRanges[category];
	if (gradeLevel < min || gradeLevel > max) {
		return `Tingkat kelas harus antara ${min} dan ${max} untuk kategori ${category.toUpperCase()}.`;
	}
	return null;
}

export function isContentCompleted(item: ContentListItem): boolean {
	const checks: boolean[] = [];
	if (item.hasVideo) checks.push(item.videoCompleted === true);
	if (item.hasNote) checks.push(item.noteCompleted === true);
	if (item.hasPracticeQuestions) checks.push(item.practiceQuestionsCompleted === true);
	return checks.length > 0 && checks.every(Boolean);
}
