import { db } from "@bimbelbeta/db";
import { createScoringRepository, type ScoringRepository } from "@/features/tryout/scoring.repository";
import { createQuestionRepository, type QuestionRepository } from "./repository";

export type QuestionScoringRepository = Pick<
	ScoringRepository,
	"getAffectedTryoutIdsByQuestionId" | "getAffectedTryoutIdsByChoiceId" | "recalculateTryoutScores"
>;

export type QuestionTransaction = {
	questionRepository: QuestionRepository;
	scoringRepository: QuestionScoringRepository;
};

export const runQuestionTransaction = <T>(fn: (transaction: QuestionTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			questionRepository: createQuestionRepository(tx),
			scoringRepository: createScoringRepository(tx),
		}),
	);
