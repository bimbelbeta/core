import { db } from "@bimbelbeta/db";
import { DomainError, withErrorFallback } from "@/lib/domain-error";
import { type AnswerFields, createTryoutRepository, type TryoutRepository } from "./repository";

export type ActiveSubtestRepository = Pick<
	TryoutRepository,
	"getOngoingAttemptByTryoutIdAndUserId" | "isQuestionInSubtest" | "upsertAnswer" | "toggleAnswerDoubtful"
>;

export type SaveAnswerInput =
	| { tryoutId: number; questionId: number; answerType: "choice"; selectedChoiceId: number }
	| { tryoutId: number; questionId: number; answerType: "complex"; selectedChoiceIds: number[] }
	| { tryoutId: number; questionId: number; answerType: "essay"; essayAnswer: string };

export function createActiveSubtestService({ tryoutRepository }: { tryoutRepository: ActiveSubtestRepository }) {
	async function require(tryoutId: number, userId: string) {
		const attempt = await tryoutRepository.getOngoingAttemptByTryoutIdAndUserId(tryoutId, userId);
		if (!attempt) throw new DomainError("BAD_REQUEST", "Tidak ada pengerjaan yang aktif");

		const now = new Date();
		if (attempt.breakEndsAt && attempt.breakEndsAt > now) throw new DomainError("BAD_REQUEST", "Subtes belum dimulai");

		const subtest = attempt.subtestAttempts.find((item) => item.status === "ongoing");
		if (!subtest) {
			throw new DomainError(
				"BAD_REQUEST",
				attempt.breakEndsAt !== null ? "Subtes belum dimulai" : "Tidak ada subtest yang aktif",
			);
		}
		if (subtest.deadline && subtest.deadline <= now) {
			throw new DomainError("BAD_REQUEST", "Batas waktu subtest telah habis");
		}

		return { attemptId: attempt.id, subtestId: subtest.subtestId };
	}

	async function requireQuestionInActiveSubtest(tryoutId: number, questionId: number, userId: string) {
		const { attemptId, subtestId } = await require(tryoutId, userId);
		const belongs = await tryoutRepository.isQuestionInSubtest(subtestId, questionId);
		if (!belongs) {
			throw new DomainError("BAD_REQUEST", "Soal tidak termasuk dalam subtes yang sedang aktif");
		}
		return attemptId;
	}

	return {
		require,

		async saveAnswer(input: SaveAnswerInput, userId: string) {
			const attemptId = await requireQuestionInActiveSubtest(input.tryoutId, input.questionId, userId);
			const answerFields: AnswerFields = {
				selectedChoiceId: input.answerType === "choice" ? input.selectedChoiceId : null,
				selectedChoiceIds: input.answerType === "complex" ? input.selectedChoiceIds : null,
				essayAnswer: input.answerType === "essay" ? input.essayAnswer : null,
			};
			await withErrorFallback("Gagal menyimpan jawaban.", () =>
				tryoutRepository.upsertAnswer(attemptId, input.questionId, answerFields),
			);
			return { success: true as const };
		},

		async toggleRaguRagu(input: { tryoutId: number; questionId: number }, userId: string) {
			const attemptId = await requireQuestionInActiveSubtest(input.tryoutId, input.questionId, userId);
			await withErrorFallback("Gagal menyimpan status ragu-ragu.", () =>
				tryoutRepository.toggleAnswerDoubtful(attemptId, input.questionId),
			);
			return { success: true as const };
		},
	};
}

export const activeSubtestService = createActiveSubtestService({
	tryoutRepository: createTryoutRepository(db),
});
