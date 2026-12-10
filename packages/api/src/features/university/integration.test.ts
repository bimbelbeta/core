import { afterAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { studyProgram, university } from "@bimbelbeta/db/schema/university";
import { call } from "@orpc/server";
import { like } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const testSessionId = `university-integration-${crypto.randomUUID()}`;
const slugPrefix = "university-integration-";
const session = makeSession({ id: testSessionId, role: "admin", tryoutCredits: 0 });
const options = { context: { session } };
const missingId = 999_999_999;

describe.skipIf(!enabled)("university feature integration", () => {
	afterAll(async () => {
		await db.delete(university).where(like(university.slug, `${slugPrefix}%`));
		await db.delete(studyProgram).where(like(studyProgram.slug, `${slugPrefix}%`));
	});

	test("a bad university id still returns NOT_FOUND from every university find", async () => {
		await expect(call(appRouter.university.find, { id: missingId }, options)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Universitas tidak ditemukan",
		});
		await expect(call(appRouter.admin.university.universities.find, { id: missingId }, options)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Universitas tidak ditemukan",
		});
		await expect(call(appRouter.admin.university.studyPrograms.find, { id: missingId }, options)).rejects.toMatchObject(
			{
				code: "NOT_FOUND",
				message: "Program studi tidak ditemukan",
			},
		);
		await expect(
			call(appRouter.admin.university.universityPrograms.find, { id: missingId }, options),
		).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Program universitas tidak ditemukan",
		});
		await expect(
			call(appRouter.admin.university.universityPrograms.removeYearlyData, { id: missingId, year: 2024 }, options),
		).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Data tahunan tidak ditemukan",
		});
	});

	test("an admin can create and remove a university with the unchanged responses", async () => {
		const slug = `${slugPrefix}${crypto.randomUUID()}`;
		const created = await call(
			appRouter.admin.university.universities.create,
			{ name: "Universitas Uji Coba", slug },
			options,
		);
		expect(created.message).toBe("Universitas berhasil dibuat");
		expect(typeof created.id).toBe("number");

		const found = await call(appRouter.admin.university.universities.find, { id: created.id }, options);
		expect(found).toMatchObject({ name: "Universitas Uji Coba", slug, isActive: true });

		const updated = await call(
			appRouter.admin.university.universities.update,
			{ id: created.id, location: "Depok" },
			options,
		);
		expect(updated).toEqual({ message: "Universitas berhasil diperbarui" });

		const removed = await call(appRouter.admin.university.universities.remove, { id: created.id }, options);
		expect(removed).toEqual({ message: "Universitas berhasil dihapus" });

		await expect(call(appRouter.admin.university.universities.find, { id: created.id }, options)).rejects.toMatchObject(
			{
				code: "NOT_FOUND",
			},
		);
	});

	test("a taken slug is rejected when creating or renaming a university or study program", async () => {
		const slug = `${slugPrefix}${crypto.randomUUID()}`;
		const taken = { code: "BAD_REQUEST", message: `Slug "${slug}" sudah digunakan` };
		const first = await call(appRouter.admin.university.universities.create, { name: "Universitas A", slug }, options);

		await expect(
			call(appRouter.admin.university.universities.create, { name: "Universitas B", slug }, options),
		).rejects.toMatchObject(taken);

		const second = await call(
			appRouter.admin.university.universities.create,
			{ name: "Universitas B", slug: `${slug}-b` },
			options,
		);
		await expect(
			call(appRouter.admin.university.universities.update, { id: second.id, slug }, options),
		).rejects.toMatchObject(taken);
		await expect(
			call(appRouter.admin.university.universities.update, { id: first.id, slug }, options),
		).resolves.toEqual({ message: "Universitas berhasil diperbarui" });

		const program = await call(
			appRouter.admin.university.studyPrograms.create,
			{ name: "Program A", slug, category: "SAINTEK" },
			options,
		);
		await expect(
			call(appRouter.admin.university.studyPrograms.create, { name: "Program B", slug, category: "SAINTEK" }, options),
		).rejects.toMatchObject(taken);
		const otherProgram = await call(
			appRouter.admin.university.studyPrograms.create,
			{ name: "Program B", slug: `${slug}-b`, category: "SAINTEK" },
			options,
		);
		await expect(
			call(appRouter.admin.university.studyPrograms.update, { id: otherProgram.id, slug }, options),
		).rejects.toMatchObject(taken);
		await expect(
			call(appRouter.admin.university.studyPrograms.update, { id: program.id, slug }, options),
		).resolves.toEqual({ message: "Program studi berhasil diperbarui" });
	});

	test("a member can browse universities and university programs", async () => {
		const universities = await call(appRouter.university.list, {}, options);
		expect(Array.isArray(universities.items)).toBe(true);
		expect(universities.pageInfo).toBeObject();

		const programs = await call(appRouter.university.listPrograms, {}, options);
		expect(Array.isArray(programs.items)).toBe(true);

		const adminPrograms = await call(appRouter.admin.university.universityPrograms.list, {}, options);
		expect(Array.isArray(adminPrograms.items)).toBe(true);
	});
});
