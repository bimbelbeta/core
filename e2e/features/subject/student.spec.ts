import { expect, test } from "@playwright/test";
import { STORAGE_STATE_PATHS } from "../../fixtures/accounts";
import { createSubjectWithLesson } from "./data";

test.describe("lesson progress", () => {
	test("completes a lesson by opening its video and note, and keeps the progress", async ({ page, playwright }) => {
		const admin = await playwright.request.newContext({ storageState: STORAGE_STATE_PATHS.superadmin });
		const subjectName = await createSubjectWithLesson(admin);
		await admin.dispose();
		await page.route(/\/\/www\.youtube\.com\//, (route) => route.abort());

		await page.goto("/classes");
		await page.getByPlaceholder("Cari kelas...").fill(subjectName);
		await expect(page).toHaveURL(/[?&]q=/);
		await page.getByRole("link", { name: subjectName }).click();
		await expect(page.getByText("0/1 materi selesai")).toBeVisible();

		await page.getByRole("link", { name: "Video materi" }).click();
		await expect(page.getByRole("heading", { name: "Materi pertama" })).toBeVisible();
		await page.getByRole("link", { name: "Selanjutnya" }).click();
		await expect(page.getByText("Isi catatan pertama")).toBeVisible();

		await page.getByRole("link", { name: "Kembali" }).click();
		await expect(page.getByText("1/1 materi selesai")).toBeVisible();
		await page.reload();
		await expect(page.getByText("1/1 materi selesai")).toBeVisible();
	});
});
