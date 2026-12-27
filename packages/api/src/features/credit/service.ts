import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import { buildStringIdCursorPage, decodeStringIdPage } from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import { createCreditRepository } from "./repository";
import type { CreditRepository } from "./repository";

export type CreditServiceDependencies = {
	creditRepository: CreditRepository;
};

export function createCreditService({ creditRepository }: CreditServiceDependencies) {
	return {
		async getCreditBalance(caller: Session["user"]) {
			const row = await creditRepository.getCreditBalanceByUserId(caller.id);
			return { balance: row?.tryoutCredits ?? 0 };
		},

		async adjustCredits(input: { userId: string; amount: number; note?: string }) {
			const note = input.note || (input.amount > 0 ? "Admin grant" : "Admin adjustment");

			return creditRepository.transaction(async (creditRepository) => {
				const targetUser = await creditRepository.lockCreditBalanceByUserId(input.userId);
				if (!targetUser) throw new DomainError("NOT_FOUND", "Pengguna tidak ditemukan");

				const previousBalance = targetUser.tryoutCredits;
				if (previousBalance + input.amount < 0) {
					throw new DomainError("BAD_REQUEST", "Kredit tidak boleh negatif");
				}

				const write = await creditRepository.applyCreditAdjustment({
					userId: input.userId,
					amount: input.amount,
					note,
				});
				if (!write) throw new DomainError("NOT_FOUND", "Pengguna tidak ditemukan");

				return {
					userId: input.userId,
					previousBalance,
					newBalance: write.newBalance,
					adjustment: input.amount,
				};
			});
		},

		async getUserCreditDetail(input: { userId: string }) {
			const [targetUser, history] = await Promise.all([
				creditRepository.getCreditSummaryByUserId(input.userId),
				creditRepository.getCreditHistoryByUserId(input.userId),
			]);
			if (!targetUser) throw new DomainError("NOT_FOUND", "Pengguna tidak ditemukan");

			return { user: targetUser, history };
		},

		async getCreditPackages(input: PageInput | undefined) {
			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input);

			const rows = await creditRepository.getCreditPackages({
				cursorId: cursorId ?? null,
				isBackward: backward,
				limit,
			});

			return buildStringIdCursorPage(rows, limit, backward, hasCursor);
		},
	};
}

export const creditService = createCreditService({
	creditRepository: createCreditRepository(db),
});
