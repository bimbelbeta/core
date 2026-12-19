import { expect, test } from "@playwright/test";
import { E2E_ACCOUNTS } from "../../fixtures/accounts";

test.describe("login flow", () => {
	test("shows an error for invalid credentials", async ({ page }) => {
		await page.goto("/login");
		await page.getByLabel("Email").fill(E2E_ACCOUNTS.student.email);
		await page.getByLabel("Password", { exact: true }).fill("wrong-password");
		await page.getByRole("button", { name: "Masuk", exact: true }).click();

		await expect(page.getByText("Email atau password salah.")).toBeVisible();
		await expect(page).toHaveURL(/\/login/);
	});

	test("redirects student to /dashboard after login", async ({ page }) => {
		await page.goto("/login");
		await page.getByLabel("Email").fill(E2E_ACCOUNTS.student.email);
		await page.getByLabel("Password", { exact: true }).fill(E2E_ACCOUNTS.student.password);
		await page.getByRole("button", { name: "Masuk", exact: true }).click();

		await expect(page).toHaveURL(/\/dashboard/);
	});
});
