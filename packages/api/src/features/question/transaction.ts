import { db } from "@bimbelbeta/db";
import { createScoringRepository, type ScoringRepository } from "@/features/tryout/scoring.repository";
import { createQuestionRepository, type QuestionRepository } from "./repository";

export type QuestionScoringRepository = Pick<
	ScoringRepository,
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
			scoring: createScoringRepository(trx),
		}),
	);
