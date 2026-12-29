import { expect, test } from "@playwright/test";
import { E2E_WEB_URL, STORAGE_STATE_PATHS } from "../../fixtures/accounts";
import { createSubtestWithQuestions } from "./data";

test.describe("authoring", () => {
	test("publishes a tryout built from scratch that a student can take and get graded on", async ({ page, browser }) => {
		const title = `Tryout baru ${Date.now()}`;

		await page.goto("/admin/tryouts");
		await page.getByRole("button", { name: "Tambah tryout" }).click();
		const tryoutDialog = page.getByRole("dialog", { name: "Tambah tryout" });
		await tryoutDialog.getByLabel("Judul").fill(title);
		await tryoutDialog.getByRole("button", { name: "Tambah tryout" }).click();
		await expect(tryoutDialog).toBeHidden();
		await page.getByRole("link", { name: title }).click();

		await page.getByRole("tab", { name: "Subtest" }).click();
		await page.getByRole("button", { name: "Buat subtest pertama" }).click();
		const subtestDialog = page.getByRole("dialog", { name: "Tambah subtest" });
		await subtestDialog.getByLabel("Nama").fill("Penalaran baru");
		await subtestDialog.getByRole("button", { name: "Tambah subtest" }).click();
		await expect(subtestDialog).toBeHidden();
		await page.getByRole("link", { name: "Penalaran baru" }).click();

		await page.getByRole("link", { name: "Buat soal" }).click();
		const questionDialog = page.getByRole("dialog", { name: "Buat soal" });
		await questionDialog.getByRole("textbox", { name: "Konten soal" }).fill("Ibu kota Jawa Barat adalah");
		for (const [code, city] of Object.entries({
			A: "Semarang",
			B: "Bandung",
			C: "Surabaya",
			D: "Serang",
			E: "Medan",
		})) {
			await questionDialog.getByRole("textbox", { name: `Pilihan ${code}` }).fill(city);
		}
		await questionDialog.getByRole("checkbox", { name: "Jawaban benar" }).nth(1).click();
		await questionDialog.getByRole("button", { name: "Simpan soal" }).click();
		await expect(questionDialog).toBeHidden();
		await expect(page.getByRole("link", { name: "Ibu kota Jawa Barat adalah" })).toBeVisible();

		await page.getByRole("button", { name: "Terbitkan tryout" }).click();
		const publishWarning = page.getByRole("alertdialog").or(page.getByRole("dialog"));
		await expect(publishWarning.getByText("Belum ada pembahasan")).toBeVisible();
		await publishWarning.getByRole("button", { name: "Terbitkan tetap" }).click();
		await expect(page.getByRole("button", { name: "Terbitkan tryout" })).toBeHidden();

		const studentContext = await browser.newContext({
			baseURL: E2E_WEB_URL,
			storageState: STORAGE_STATE_PATHS.student,
		});
		const studentPage = await studentContext.newPage();
		await studentPage.goto("/tryout?level=utbk&tab=daftar");
		await studentPage
			.getByRole("article")
			.filter({ hasText: title })
			.getByRole("button", { name: "Kerjakan tryout" })
			.click();
		await studentPage.getByRole("button", { name: "Mulai", exact: true }).click();
		await studentPage.getByRole("alertdialog").getByRole("button", { name: "Mulai sekarang" }).click();
		await expect(studentPage.getByText("Ibu kota Jawa Barat adalah")).toBeVisible();
		await studentPage.getByRole("radio", { name: "Bandung" }).click();
		await studentPage.getByRole("button", { name: "Selesai" }).click();
		await studentPage.getByRole("button", { name: "Selesaikan tryout" }).click();
		await expect(studentPage).toHaveURL(/\/tryout\/results\/\d+/);
		await expect(studentPage.getByRole("row", { name: "Penalaran baru 1.000" })).toBeVisible();
		await studentContext.close();
	});
});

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
