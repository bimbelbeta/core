import { describe, expect, test } from "bun:test";
import type { Session } from "@/context";
import { createDateStringIdCursor } from "@/lib/pagination/cursor";
import type { ListUsersParams, UserRepository, UserRow, UserUpdateValues } from "./repository";
import { createUserService } from "./service";

const memberUser = {
	id: "user-1",
	name: "Member",
	email: "member@example.com",
	emailVerified: true,
	image: null,
	createdAt: new Date("2024-01-01"),
	updatedAt: new Date("2024-01-01"),
	role: "user",
	premiumExpiresAt: null,
	tryoutCredits: 0,
	targetUniversityId: null,
	targetStudyProgramId: null,
} satisfies Session["user"];

const targetRow = {
	university: { id: 1, name: "Universitas Contoh", slug: "universitas-contoh", logo: null },
	studyProgram: {
		id: 2,
		name: "Teknik Informatika",
		slug: "teknik-informatika",
		category: "SAINTEK",
		accreditation: "Unggul",
		averageScore: 600,
	},
} as const;

function userRow(id: string): UserRow {
	return {
		id,
		name: `Member ${id}`,
		username: null,
		email: `${id}@example.com`,
		emailVerified: true,
		image: null,
		createdAt: new Date("2024-01-01"),
		updatedAt: new Date("2024-01-01"),
		role: "user",
		premiumExpiresAt: null,
		tryoutCredits: 0,
		targetUniversityId: null,
		targetStudyProgramId: null,
	};
}

function fakeUniversityPrograms() {
	return {
		getUniversityProgramDetailByUniversityIdAndStudyProgramId: async () => undefined,
		getUniversityProgramByUniversityIdAndStudyProgramId: async () => undefined,
	};
}

function fakeRepository(): UserRepository {
	return {
		updateUserTarget: async () => undefined,
		getUsers: async () => [],
		getUserById: async () => undefined,
		getCreditHistoryByUserId: async () => [],
		updateUser: async () => undefined,
		grantUserPremium: async () => undefined,
		countDashboardUsers: async () => undefined,
	};
}

describe("user service", () => {
	test("returns null targets when the member has none", async () => {
		const service = createUserService({
			userRepository: fakeRepository(),
			universityProgramRepository: fakeUniversityPrograms(),
		});
		const result = await service.getTarget(memberUser.id);
		expect(result).toEqual({ university: null, studyProgram: null });
	});

	test("returns the target pair when the repository finds it", async () => {
		const userRepository = fakeRepository();
		userRepository.getUserById = async () => ({
			...userRow(memberUser.id),
			targetUniversityId: 1,
			targetStudyProgramId: 2,
		});
		const service = createUserService({
			userRepository,
			universityProgramRepository: {
				...fakeUniversityPrograms(),
				getUniversityProgramDetailByUniversityIdAndStudyProgramId: async () => targetRow,
			},
		});
		const result = await service.getTarget(memberUser.id);
		expect(result).toEqual(targetRow);
	});

	test("returns null targets for a dangling target", async () => {
		const userRepository = fakeRepository();
		userRepository.getUserById = async () => ({
			...userRow(memberUser.id),
			targetUniversityId: 1,
			targetStudyProgramId: 2,
		});
		const service = createUserService({
			userRepository,
			universityProgramRepository: fakeUniversityPrograms(),
		});
		const result = await service.getTarget(memberUser.id);
		expect(result).toEqual({ university: null, studyProgram: null });
	});

	test("saves the target when the combination exists", async () => {
		const userRepository = fakeRepository();
		userRepository.updateUserTarget = async () => ({
			id: memberUser.id,
			targetUniversityId: 1,
			targetStudyProgramId: 2,
		});
		const service = createUserService({
			userRepository,
			universityProgramRepository: {
				...fakeUniversityPrograms(),
				getUniversityProgramByUniversityIdAndStudyProgramId: async () => ({ id: 9 }),
			},
		});
		const result = await service.updateTarget(memberUser.id, { universityId: 1, studyProgramId: 2 });
		expect(result).toEqual({ id: memberUser.id, targetUniversityId: 1, targetStudyProgramId: 2 });
	});

	test("rejects an invalid combination with BAD_REQUEST", async () => {
		const service = createUserService({
			userRepository: fakeRepository(),
			universityProgramRepository: fakeUniversityPrograms(),
		});
		const call = service.updateTarget(memberUser.id, { universityId: 1, studyProgramId: 2 });
		await expect(call).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Kombinasi universitas dan program studi tidak valid",
		});
	});

	test("reports INTERNAL_SERVER_ERROR when the target update writes nothing", async () => {
		const service = createUserService({
			userRepository: fakeRepository(),
			universityProgramRepository: {
				...fakeUniversityPrograms(),
				getUniversityProgramByUniversityIdAndStudyProgramId: async () => ({ id: 9 }),
			},
		});
		const call = service.updateTarget(memberUser.id, { universityId: 1, studyProgramId: 2 });
		await expect(call).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR", message: "Gagal menyimpan target" });
	});

	test("builds a forward page from the listed rows", async () => {
		const userRepository = fakeRepository();
		userRepository.getUsers = async () => [userRow("a"), userRow("b"), userRow("c")];
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		const result = await service.getUsers({ limit: 2 });
		expect(result.items.map((row) => row.id)).toEqual(["a", "b"]);
		expect(result.pageInfo).toMatchObject({ hasNextPage: true, hasPreviousPage: false });
		expect(result.pageInfo.startCursor).toBe(createDateStringIdCursor(new Date("2024-01-01"), "a"));
		expect(result.pageInfo.endCursor).toBe(createDateStringIdCursor(new Date("2024-01-01"), "b"));
	});

	test("clamps the page size to 100 and defaults it to 20", async () => {
		const userRepository = fakeRepository();
		let received: ListUsersParams | undefined;
		userRepository.getUsers = async (params) => {
			received = params;
			return [];
		};
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		await service.getUsers({ limit: 500 });
		expect(received?.limit).toBe(100);
		await service.getUsers({});
		expect(received?.limit).toBe(20);
	});

	test("builds a backward page from the listed rows", async () => {
		const userRepository = fakeRepository();
		userRepository.getUsers = async () => [userRow("c"), userRow("b"), userRow("a")];
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		const result = await service.getUsers({ before: createDateStringIdCursor(new Date("2024-01-01"), "d"), limit: 2 });
		expect(result.items.map((row) => row.id)).toEqual(["b", "c"]);
		expect(result.pageInfo).toMatchObject({ hasNextPage: true, hasPreviousPage: true });
	});

	test("defaults to newest users and forwards the requested sort", async () => {
		const userRepository = fakeRepository();
		const received: ListUsersParams[] = [];
		userRepository.getUsers = async (params) => {
			received.push(params);
			return [];
		};
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		await service.getUsers({});
		await service.getUsers({ sort: "terlama" });

		expect(received.map((params) => params.newestFirst)).toEqual([true, false]);
	});

	test("finds a user with its credit history", async () => {
		const userRepository = fakeRepository();
		userRepository.getUserById = async () => userRow(memberUser.id);
		userRepository.getCreditHistoryByUserId = async () => [
			{
				id: "b4d64a2c-8ce1-4f5f-9a44-1e72a06b3cd0",
				userId: memberUser.id,
				transactionId: null,
				tryoutAttemptId: null,
				amount: 1,
				balanceAfter: 1,
				note: null,
				createdAt: new Date("2024-02-01"),
			},
		];
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		const result = await service.getUser(memberUser.id);
		expect(result.user.id).toBe(memberUser.id);
		expect(result.creditHistory).toHaveLength(1);
		expect(result.creditHistory[0]?.amount).toBe(1);
	});

	test("reports NOT_FOUND for a missing user", async () => {
		const service = createUserService({
			userRepository: fakeRepository(),
			universityProgramRepository: fakeUniversityPrograms(),
		});
		await expect(service.getUser("missing-user")).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "User tidak ditemukan",
		});
	});

	test("updates an existing user and converts the premium expiry", async () => {
		const userRepository = fakeRepository();
		userRepository.getUserById = async () => userRow(memberUser.id);
		let written: UserUpdateValues | undefined;
		userRepository.updateUser = async (_userId, values) => {
			written = values;
			return userRow(memberUser.id);
		};
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		const expiresAt = new Date("2030-01-01");
		const result = await service.updateUser(memberUser.id, {
			role: "admin",
			premiumExpiresAt: expiresAt,
		});
		expect(result).toEqual({ message: "User berhasil diperbarui" });
		expect(written).toMatchObject({ role: "admin", premiumExpiresAt: expiresAt });
		expect(written?.updatedAt).toBeInstanceOf(Date);
	});

	test("reports NOT_FOUND when updating a missing user", async () => {
		const service = createUserService({
			userRepository: fakeRepository(),
			universityProgramRepository: fakeUniversityPrograms(),
		});
		await expect(service.updateUser("missing-user", { role: "admin" })).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "User tidak ditemukan",
		});
	});

	test("reports NOT_FOUND when the profile update matches no row", async () => {
		const userRepository = fakeRepository();
		userRepository.getUserById = async () => userRow(memberUser.id);
		const service = createUserService({ userRepository, universityProgramRepository: fakeUniversityPrograms() });
		await expect(service.updateUser(memberUser.id, { premiumExpiresAt: null })).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "User tidak ditemukan",
		});
	});
});
