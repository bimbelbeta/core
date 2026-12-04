import { db } from "@bimbelbeta/db";
import { createTryoutScoringRepository, type TryoutScoringRepository } from "@/features/tryout/scoring.repository";
import { createQuestionRepository, type QuestionRepository } from "./repository";

export type QuestionScoringRepository = Pick<
	TryoutScoringRepository,
	"findAffectedTryoutIdsByQuestionId" | "findAffectedTryoutIdsByChoiceId" | "recalculateForTryouts"
>;

export type QuestionTransaction = {
	repository: QuestionRepository;
	scoring: QuestionScoringRepository;
};

export const runQuestionTransaction = <T>(fn: (transaction: QuestionTransaction) => Promise<T>): Promise<T> =>
	db.transaction((trx) =>
		fn({
			repository: createQuestionRepository(trx),
			scoring: createTryoutScoringRepository(trx),
		}),
	);
