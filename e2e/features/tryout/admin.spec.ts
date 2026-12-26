import { expect, test } from "@playwright/test";
import { createSubtestWithQuestions } from "./data";

test.describe("subtest questions", () => {
	test("removes a selected range, and keeps the selection when the removal fails", async ({ page }) => {
		const { tryoutId, subtestId } = await createSubtestWithQuestions(page.request, [
			"Soal pertama",
			"Soal kedua",
			"Soal ketiga",
			"Soal keempat",
		]);
		await page.goto(`/admin/tryouts/${tryoutId}?tab=subtests&subtest=${subtestId}`);
		await page.getByRole("checkbox", { name: "Pilih soal nomor 2" }).click();
		await page.getByRole("checkbox", { name: "Pilih soal nomor 4" }).click({ modifiers: ["Shift"] });
		await expect(page.getByText("3 dipilih")).toBeVisible();

		await page.route("**/rpc/admin/tryout/questionsBulk/bulkRemoveQuestionsFromSubtest", (route) => route.abort());
		await page.getByRole("button", { name: "Lepas soal", exact: true }).click();
		const dialog = page.getByRole("alertdialog", { name: "Lepas 3 soal dari subtest?" });
		await dialog.getByRole("button", { name: "Lepas 3 soal" }).click();
		await expect(dialog.getByRole("alert")).toContainText("Koneksi bermasalah");
		await dialog.getByRole("button", { name: "Batal" }).click();
		await expect(page.getByText("3 dipilih")).toBeVisible();

		await page.unroute("**/rpc/admin/tryout/questionsBulk/bulkRemoveQuestionsFromSubtest");
		await page.getByRole("button", { name: "Lepas soal", exact: true }).click();
		await dialog.getByRole("button", { name: "Lepas 3 soal" }).click();
		await expect(dialog).toBeHidden();

		await page.reload();
		await expect(page.getByRole("link", { name: "Soal pertama" })).toBeVisible();
		await expect(page.getByRole("checkbox", { name: /Pilih soal nomor/ })).toHaveCount(1);
	});
});
