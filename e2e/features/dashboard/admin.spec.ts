import { expect, test } from "@playwright/test";

test.describe("admin smoke", () => {
	test("loads authenticated admin dashboard without logging in via UI", async ({ page }) => {
		await page.goto("/admin/dashboard");
		await expect(page).toHaveURL(/\/admin\/dashboard/);
	});
});
