import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { account, user } from "@/schema/auth";
import { universityStudyProgram } from "@/schema/university";

export const UAT_USERS = [
	{
		id: "uat-student-main",
		name: "Bimo Siswa UAT",
		email: "student-uat@bimbelbeta.local",
		role: "user" as const,
	},
	{
		id: "uat-student-rival-1",
		name: "Alya Pratama",
		email: "rival-1@bimbelbeta.local",
		role: "user" as const,
	},
	{
		id: "uat-student-rival-2",
		name: "Raka Wijaya",
		email: "rival-2@bimbelbeta.local",
		role: "user" as const,
	},
	{
		id: "uat-student-rival-3",
		name: "Nadia Kusuma",
		email: "rival-3@bimbelbeta.local",
		role: "user" as const,
	},
	{
		id: "uat-superadmin-main",
		name: "Superadmin UAT",
		email: "superadmin-uat@bimbelbeta.local",
		role: "superadmin" as const,
	},
] as const;

export async function seedUatUsers(db: NodePgDatabase) {
	const passwordHash = await hashPassword("Password123!");
	const programs = await db
		.select({
			universityId: universityStudyProgram.universityId,
			studyProgramId: universityStudyProgram.studyProgramId,
		})
		.from(universityStudyProgram)
		.limit(4);

	for (let i = 0; i < UAT_USERS.length; i++) {
		const uatUser = UAT_USERS[i];
		if (!uatUser) continue;
		const target = uatUser.role === "user" ? programs[i % Math.max(programs.length, 1)] : undefined;

		await db
			.insert(user)
			.values({
				id: uatUser.id,
				name: uatUser.name,
				email: uatUser.email,
				emailVerified: true,
				role: uatUser.role,
				targetUniversityId: target?.universityId ?? null,
				targetStudyProgramId: target?.studyProgramId ?? null,
			})
			.onConflictDoUpdate({
				target: user.id,
				set: {
					name: uatUser.name,
					email: uatUser.email,
					emailVerified: true,
					role: uatUser.role,
					targetUniversityId: target?.universityId ?? null,
					targetStudyProgramId: target?.studyProgramId ?? null,
				},
			});

		const accountId = `${uatUser.id}-credential`;
		await db
			.insert(account)
			.values({
				id: accountId,
				accountId: uatUser.id,
				providerId: "credential",
				userId: uatUser.id,
				password: passwordHash,
			})
			.onConflictDoUpdate({
				target: account.id,
				set: { password: passwordHash },
			});
	}
}

export async function clearUatUsers(db: NodePgDatabase) {
	for (const uatUser of UAT_USERS) {
		await db.delete(user).where(eq(user.id, uatUser.id));
	}
}
