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

test.describe("registration", () => {
	test("registers, saves a target, logs out, and returns to a protected page after logging in", async ({ page }) => {
		const email = `daftar-${Date.now()}@bimbelbeta.local`;
		const { password } = E2E_ACCOUNTS.student;

		await page.goto("/register");
		await page.getByLabel("Nama").fill("Siswa Daftar");
		await page.getByLabel("Email").fill(email);
		await page.getByLabel("Password", { exact: true }).fill(password);
		await page.getByRole("textbox", { name: "Konfirmasi password" }).fill(password);
		await page.getByRole("button", { name: "Daftar", exact: true }).click();
		await expect(page).toHaveURL(/\/dashboard/);

		await page.getByRole("button", { name: "Pilih target" }).click();
		const targetDialog = page.getByRole("dialog", { name: "Pilih target universitas" });
		await targetDialog.getByLabel("Target universitas").click();
		await page.getByRole("option", { name: "Universitas Gadjah Mada" }).click();
		await targetDialog.getByLabel("Target program studi").click();
		await page.getByRole("option", { name: "Kedokteran" }).click();
		await targetDialog.getByRole("button", { name: "Simpan" }).click();
		await expect(targetDialog).toBeHidden();

		await page.getByRole("button", { name: "Menu akun" }).click();
		await page.getByRole("menuitem", { name: "Keluar" }).click();
		await page.getByRole("alertdialog").getByRole("button", { name: "Keluar" }).click();
		await expect(page).toHaveURL("/");

		await page.goto("/profile");
		await expect(page).toHaveURL(/\/login\?redirect=/);
		await page.getByLabel("Email").fill(email);
		await page.getByLabel("Password", { exact: true }).fill(password);
		await page.getByRole("button", { name: "Masuk", exact: true }).click();
		await expect(page).toHaveURL(/\/profile/);

		await page.goto("/dashboard");
		await expect(page.getByText("Kedokteran")).toBeVisible();
	});
});
