import type { Role } from "@bimbelbeta/contract/common/roles";
import { db } from "@bimbelbeta/db";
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

export function createUserService({
	userRepository,
	universityProgramRepository,
}: {
	userRepository: UserRepository;
	universityProgramRepository: Pick<
		UniversityProgramRepository,
		"getUniversityProgramDetailByUniversityIdAndStudyProgramId" | "getUniversityProgramByUniversityIdAndStudyProgramId"
	>;
}) {
	return {
		async getTarget(userId: string) {
			const user = await userRepository.getUserById(userId);
			if (!user?.targetUniversityId || !user.targetStudyProgramId) {
				return { university: null, studyProgram: null };
			}

			return (
				(await universityProgramRepository.getUniversityProgramDetailByUniversityIdAndStudyProgramId(
					user.targetUniversityId,
					user.targetStudyProgramId,
				)) ?? {
					university: null,
					studyProgram: null,
				}
			);
		},

		async updateTarget(userId: string, input: UpdateTargetInput) {
			const { universityId, studyProgramId } = input;

			const existing = await universityProgramRepository.getUniversityProgramByUniversityIdAndStudyProgramId(
				universityId,
				studyProgramId,
			);
			if (!existing) {
				throw new DomainError("BAD_REQUEST", "Kombinasi universitas dan program studi tidak valid");
			}

			const updated = await userRepository.updateUserTarget(userId, universityId, studyProgramId);
			if (!updated) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal menyimpan target");

			return updated;
		},

		async getUsers(input: ListUsersInput) {
			const { limit, backward, cursorDateStringId, hasCursor } = decodeDateStringIdPage(input);
			const newestFirst = input.sort !== "terlama";

			const rows = await userRepository.getUsers({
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

		async getUser(userId: string) {
			const userData = await userRepository.getUserById(userId);
			if (!userData) throw new DomainError("NOT_FOUND", "User tidak ditemukan");

			const creditHistory = await userRepository.getCreditHistoryByUserId(userId, 10);

			return {
				user: userData,
				creditHistory,
			};
		},

		async updateUser(userId: string, input: UpdateUserInput) {
			const existingUser = await userRepository.getUserById(userId);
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

			const updated = await userRepository.updateUser(userId, updateData);
			if (!updated) throw new DomainError("NOT_FOUND", "User tidak ditemukan");

			return { message: "User berhasil diperbarui" };
		},
	};
}

export const userService = createUserService({
	userRepository: createUserRepository(db),
	universityProgramRepository: createUniversityProgramRepository(db),
});
