import type { Role } from "@bimbelbeta/contract/common/roles";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import {
	createUniversityProgramRepository,
	type UniversityProgramRepository,
} from "@/features/university/university-program.repository";
import { DomainError } from "@/lib/domain-error";
import { buildDateStringIdCursorPage, decodeDateStringIdPage } from "@/lib/pagination/cursor";
import { createUserRepository, type UserRepository } from "./repository";

type UpdateTargetInput = {
	universityId: number;
	studyProgramId: number;
};

type ListUsersInput = {
	limit?: number | undefined;
	after?: string | undefined;
	before?: string | undefined;
	search?: string | undefined;
	role?: Role | undefined;
	isPremium?: boolean | undefined;
	sort?: "terbaru" | "terlama" | undefined;
};

type UpdateUserInput = {
	role?: Role | undefined;
	premiumExpiresAt?: Date | null | undefined;
};

export const createUserService = ({
	repository,
	universityPrograms,
}: {
	repository: UserRepository;
	universityPrograms: Pick<UniversityProgramRepository, "findUniversityProgramDetail" | "findUniversityProgramByPair">;
}) => ({
	async getTarget(user: Session["user"]) {
		if (!user.targetUniversityId || !user.targetStudyProgramId) {
			return { university: null, studyProgram: null };
		}

		return (
			(await universityPrograms.findUniversityProgramDetail(user.targetUniversityId, user.targetStudyProgramId)) ?? {
				university: null,
				studyProgram: null,
			}
		);
	},

	async updateTarget(user: Session["user"], input: UpdateTargetInput) {
		const { universityId, studyProgramId } = input;

		const existing = await universityPrograms.findUniversityProgramByPair(universityId, studyProgramId);
		if (!existing) {
			throw new DomainError("BAD_REQUEST", "Kombinasi universitas dan program studi tidak valid");
		}

		const updated = await repository.updateUserTarget(user.id, universityId, studyProgramId);
		if (!updated) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal menyimpan target");

		return updated;
	},

	async listUsers(input: ListUsersInput) {
		const { limit, backward, cursorDateStringId, hasCursor } = decodeDateStringIdPage(input);
		const newestFirst = input.sort !== "terlama";

		const rows = await repository.listUsers({
			limit,
			cursorCreatedAt: cursorDateStringId,
			isBackward: backward,
			search: input.search,
			role: input.role,
			isPremium: input.isPremium,
			newestFirst,
			now: new Date(),
		});

		return buildDateStringIdCursorPage(rows, limit, backward, hasCursor);
	},

	async findUser(userId: string) {
		const userData = await repository.findById(userId);
		if (!userData) throw new DomainError("NOT_FOUND", "User tidak ditemukan");

		const creditHistory = await repository.findCreditHistory(userId, 10);

		return {
			user: userData,
			creditHistory,
		};
	},

	async updateUser(userId: string, input: UpdateUserInput) {
		const existingUser = await repository.findById(userId);
		if (!existingUser) throw new DomainError("NOT_FOUND", "User tidak ditemukan");

		const updateData: {
			role?: Role;
			premiumExpiresAt?: Date | null;
			updatedAt: Date;
		} = {
			updatedAt: new Date(),
		};

		if (input.role !== undefined) updateData.role = input.role;
		if (input.premiumExpiresAt !== undefined) {
			updateData.premiumExpiresAt = input.premiumExpiresAt ? new Date(input.premiumExpiresAt) : null;
		}

		const updated = await repository.updateUser(userId, updateData);
		if (!updated) throw new DomainError("NOT_FOUND", "User tidak ditemukan");

		return { message: "User berhasil diperbarui" };
	},

	async deleteUsers(userIds: string[]) {
		if (userIds.length === 0) throw new DomainError("UNPROCESSABLE_CONTENT", "Tidak ada user yang dipilih");

		await repository.deleteUsers(userIds);

		return { message: `${userIds.length} user berhasil dihapus` };
	},
});

export const userService = createUserService({
	repository: createUserRepository(db),
	universityPrograms: createUniversityProgramRepository(db),
});
