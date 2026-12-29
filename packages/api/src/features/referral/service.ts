import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import { buildStringIdCursorPage, decodeStringIdPage } from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import { isUniqueViolation } from "@/lib/pg-errors";
import { generateReferralCode } from "./domain";
import { createReferralRepository } from "./repository";
import type { ReferralRepository } from "./repository";

export type ReferralServiceDependencies = {
	referralRepository: ReferralRepository;
};

export function createReferralService({ referralRepository }: ReferralServiceDependencies) {
	return {
		async createReferralCode(
			input: { code?: string; premiumDays: number; maxUsages?: number | null; validUntil?: Date | null },
			user: Session["user"],
		) {
			const code = input.code ? input.code.toUpperCase() : generateReferralCode();

			const existing = await referralRepository.getReferralCodeByCode(code);
			if (existing) throw new DomainError("UNPROCESSABLE_CONTENT", "Kode referal sudah digunakan. Gunakan kode lain.");

			const id = crypto.randomUUID();
			const created = await referralRepository
				.createReferralCode({
					id,
					code,
					premiumDays: input.premiumDays,
					maxUsages: input.maxUsages ?? null,
					validUntil: input.validUntil ?? null,
					createdBy: user.id,
				})
				.catch((error: unknown) => {
					if (isUniqueViolation(error)) {
						throw new DomainError("UNPROCESSABLE_CONTENT", "Kode referal sudah digunakan. Gunakan kode lain.");
					}
					throw error;
				});

			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat kode referal.");

			return created;
		},

		async getReferralCodes(
			input: PageInput & {
				search?: string;
				status?: "aktif" | "nonaktif" | "kedaluwarsa" | "kuota_habis";
			},
		) {
			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input);

			const filter = input.status
				? {
						aktif: { status: true, notExpired: true, hasQuota: true },
						nonaktif: { status: false },
						kedaluwarsa: { status: true, expired: true },
						kuota_habis: { status: true, quotaReached: true },
					}[input.status]
				: undefined;

			const [rows, totalCount] = await Promise.all([
				referralRepository.getReferralCodes({
					limit,
					cursorId,
					isBackward: backward,
					search: input.search,
					filter,
				}),
				referralRepository.countReferralCodes({ search: input.search, filter }),
			]);

			const { items, pageInfo } = buildStringIdCursorPage(rows, limit, backward, hasCursor);

			return { items, pageInfo: { ...pageInfo, totalCount } };
		},

		async updateReferralCodeStatus(input: { codeId: string; status: boolean }) {
			const updated = await referralRepository.updateReferralCodeStatus(input.codeId, input.status);
			if (!updated) throw new DomainError("NOT_FOUND", "Kode referal tidak ditemukan.");

			return { message: `Kode referal berhasil ${input.status ? "diaktifkan" : "dinonaktifkan"}.` };
		},

		async deactivateReferralCodes(input: { codeIds: string[] }) {
			if (input.codeIds.length === 0) throw new DomainError("UNPROCESSABLE_CONTENT", "Tidak ada kode yang dipilih.");

			await referralRepository.deactivateReferralCodes(input.codeIds);

			return { message: `${input.codeIds.length} kode referal berhasil dinonaktifkan.` };
		},

		async getReferralUsages(input: PageInput & { codeId: string }) {
			const codeData = await referralRepository.getReferralCodeById(input.codeId);
			if (!codeData) throw new DomainError("NOT_FOUND", "Kode referal tidak ditemukan.");

			const { limit, backward, cursorId, hasCursor } = decodeStringIdPage(input);

			const [rows, activePremiumCount] = await Promise.all([
				referralRepository.getReferralUsagesByReferralCodeId({
					referralCodeId: input.codeId,
					limit,
					cursorId,
					isBackward: backward,
				}),
				referralRepository.countActivePremiumUsersByReferralCodeId(input.codeId),
			]);

			const { items, pageInfo } = buildStringIdCursorPage(rows, limit, backward, hasCursor, "usageId");

			return { referralCode: codeData, activePremiumCount, items, pageInfo };
		},

		async redeemReferralCode(input: { code: string }, user: Session["user"]) {
			const code = input.code.toUpperCase();

			return referralRepository.transaction(async (referralRepository) => {
				const codeRow = await referralRepository.lockReferralCodeByCode(code);
				if (!codeRow) throw new DomainError("NOT_FOUND", "Kode tidak ditemukan / salah.");

				if (!codeRow.status) {
					throw new DomainError("UNPROCESSABLE_CONTENT", "Kode tidak valid atau sudah dinonaktifkan.");
				}

				if (codeRow.validUntil && codeRow.validUntil < new Date()) {
					throw new DomainError("UNPROCESSABLE_CONTENT", "Kode sudah kedaluwarsa.");
				}

				if (codeRow.maxUsages !== null && codeRow.usageCount >= codeRow.maxUsages) {
					throw new DomainError("UNPROCESSABLE_CONTENT", "Kuota kode sudah habis.");
				}

				const existingUsage = await referralRepository.getReferralUsageByUserIdAndReferralCodeId(user.id, codeRow.id);
				if (existingUsage) throw new DomainError("UNPROCESSABLE_CONTENT", "Kamu sudah pernah menggunakan kode ini.");

				const id = crypto.randomUUID();
				await referralRepository.createReferralUsage({ id, userId: user.id, referralCodeId: codeRow.id });

				await referralRepository.incrementReferralCodeUsageCount(codeRow.id);

				const currentUser = await referralRepository.getUserPremiumFieldsById(user.id);

				const now = new Date();
				const baseDate =
					currentUser?.premiumExpiresAt && hasActivePremium(currentUser.premiumExpiresAt, now)
						? currentUser.premiumExpiresAt
						: now;

				const newPremiumExpiresAt = new Date(baseDate.getTime() + codeRow.premiumDays * 24 * 60 * 60 * 1000);

				await referralRepository.grantUserPremium(user.id, newPremiumExpiresAt);

				const claimedDate = newPremiumExpiresAt.toLocaleDateString("id-ID", {
					timeZone: "Asia/Jakarta",
					day: "numeric",
					month: "long",
					year: "numeric",
				});

				return {
					message: `Selamat! Akun premium kamu aktif hingga ${claimedDate}.`,
					premiumExpiresAt: newPremiumExpiresAt,
					premiumDays: codeRow.premiumDays,
				};
			});
		},
	};
}

export const referralService = createReferralService({
	referralRepository: createReferralRepository(db),
});
