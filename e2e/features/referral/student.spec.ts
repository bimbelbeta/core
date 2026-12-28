import { expect, test } from "@playwright/test";
import { STORAGE_STATE_PATHS } from "../../fixtures/accounts";
import { callApi, signInAsNewStudent } from "../../fixtures/api";

test.describe("redeem", () => {
	test("turns a student premium with a referral code and keeps it after a reload", async ({ page, playwright }) => {
		const code = `E2E${Date.now()}`;
		const admin = await playwright.request.newContext({ storageState: STORAGE_STATE_PATHS.superadmin });
		await callApi(admin, "admin/referral/create", { code, premiumDays: 30 });
		await admin.dispose();
		await signInAsNewStudent(page.context());

		await page.goto("/premium");
		await expect(page.getByRole("table", { name: "Perbandingan paket" })).toBeVisible();
		await expect(page.getByRole("button", { name: "Paket aktif" })).toHaveCount(0);

		await page.getByRole("textbox", { name: "Kode referal" }).fill(code);
		await page.getByRole("button", { name: "Tukarkan" }).click();
		const dialog = page.getByRole("dialog", { name: "Kamu sekarang Premium" });
		await expect(dialog).toContainText("30 hari ditambahkan");
		await dialog.getByRole("button", { name: "Mantap" }).click();
		await expect(page.getByRole("button", { name: "Paket aktif" })).toBeVisible();

		await page.reload();
		await expect(page.getByRole("button", { name: "Paket aktif" })).toBeVisible();
	});
});
