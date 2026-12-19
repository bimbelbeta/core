import { expect, test } from "@playwright/test";

test.describe("student smoke", () => {
	test("loads authenticated dashboard without logging in via UI", async ({ page }) => {
		await page.goto("/dashboard");
		await expect(page).toHaveURL(/\/dashboard/);
	});

	test("blocks student from accessing admin dashboard", async ({ page }) => {
		await page.goto("/admin/dashboard");
		await expect(page).not.toHaveURL(/\/admin\/dashboard/);
	});
});
