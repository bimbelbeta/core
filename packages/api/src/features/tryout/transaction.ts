import { db } from "@bimbelbeta/db";
import { createCreditRepository } from "@/features/credit/repository";
import { createTryoutRepository, type TryoutRepository, type TryoutTransaction } from "./repository";
import { createTryoutScoringRepository, type TryoutScoringRepository } from "./scoring.repository";

export const runInTransaction = <T>(fn: (transaction: TryoutTransaction) => Promise<T>): Promise<T> =>
	db.transaction((trx) => fn({ repository: createTryoutRepository(trx), credit: createCreditRepository(trx) }));

export type TryoutAdminTransaction<R = TryoutRepository> = {
	repository: R;
	scoring: Pick<TryoutScoringRepository, "findTryoutIdBySubtestId" | "recalculateForTryouts">;
};

export const runAdminTransaction = <T>(fn: (transaction: TryoutAdminTransaction) => Promise<T>): Promise<T> =>
	db.transaction((trx) =>
		fn({
			repository: createTryoutRepository(trx),
			scoring: createTryoutScoringRepository(trx),
		}),
	);
