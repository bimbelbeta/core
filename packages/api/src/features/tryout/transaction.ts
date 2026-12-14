import { db } from "@bimbelbeta/db";
import { createCreditRepository } from "@/features/credit/repository";
import { createTryoutAdminRepository, type TryoutAdminRepository } from "./admin.repository";
import { createTryoutRepository, type TryoutTransaction } from "./repository";
import { createScoringRepository, type ScoringRepository } from "./scoring.repository";
import { createSubtestQuestionRepository, type SubtestQuestionRepository } from "./subtest-question.repository";

export const runInTransaction = <T>(fn: (transaction: TryoutTransaction) => Promise<T>): Promise<T> =>
	db.transaction((trx) =>
		fn({
			repository: createTryoutRepository(trx),
			scoring: createScoringRepository(trx),
			credit: createCreditRepository(trx),
		}),
	);

export type TryoutAdminTransaction<
	AdminRepository = Omit<TryoutAdminRepository, "listRecentWithCounts">,
	SubtestQuestions = SubtestQuestionRepository,
> = {
	admin: AdminRepository;
	subtestQuestions: SubtestQuestions;
	scoring: Pick<ScoringRepository, "findTryoutIdBySubtestId" | "recalculateForTryouts">;
};

export const runAdminTransaction = <T>(fn: (transaction: TryoutAdminTransaction) => Promise<T>): Promise<T> =>
	db.transaction((trx) =>
		fn({
			admin: createTryoutAdminRepository(trx),
			subtestQuestions: createSubtestQuestionRepository(trx),
			scoring: createScoringRepository(trx),
		}),
	);
