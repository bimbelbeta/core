import { db } from "@bimbelbeta/db";
import { createCreditRepository } from "@/features/credit/repository";
import { createTryoutAdminRepository, type TryoutAdminRepository } from "./admin.repository";
import { createTryoutRepository, type TryoutTransaction } from "./repository";
import { createScoringRepository, type ScoringRepository } from "./scoring.repository";
import { createSubtestQuestionRepository, type SubtestQuestionRepository } from "./subtest-question.repository";

export const runInTransaction = <T>(fn: (transaction: TryoutTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			tryoutRepository: createTryoutRepository(tx),
			scoringRepository: createScoringRepository(tx),
			creditRepository: createCreditRepository(tx),
		}),
	);

export type TryoutAdminTransaction<
	AdminRepository = Omit<TryoutAdminRepository, "getRecentTryoutsWithCounts">,
	SubtestQuestions = SubtestQuestionRepository,
> = {
	tryoutAdminRepository: AdminRepository;
	subtestQuestionRepository: SubtestQuestions;
	scoringRepository: Pick<ScoringRepository, "getTryoutIdBySubtestId" | "recalculateTryoutScores">;
};

export const runAdminTransaction = <T>(fn: (transaction: TryoutAdminTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			tryoutAdminRepository: createTryoutAdminRepository(tx),
			subtestQuestionRepository: createSubtestQuestionRepository(tx),
			scoringRepository: createScoringRepository(tx),
		}),
	);
