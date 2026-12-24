import { expect, test } from "@playwright/test";

const TRYOUT_TITLE = "Tryout TKA SMP 2025";
const FAST_DEVICE_CLOCK_MS = 20 * 60 * 1000;

test.describe("attempt lifecycle", () => {
	test("keeps answers and time through a full attempt on a device with a fast clock", async ({ page }) => {
		await page.addInitScript((offsetMs) => {
			const deviceNow = Date.now.bind(Date);
			Date.now = () => deviceNow() + offsetMs;
		}, FAST_DEVICE_CLOCK_MS);

		await page.goto("/tryout?level=tka&tab=daftar");
		await page
			.getByRole("article")
			.filter({ hasText: TRYOUT_TITLE })
			.getByRole("button", { name: "Kerjakan tryout" })
			.click();
		await page.getByRole("button", { name: "Mulai", exact: true }).click();

		await expect(page.getByRole("heading", { name: "Matematika SMP" })).toBeVisible();
		await expect(page.getByText(/00:1[45]:\d\d/)).toBeVisible();
		await page.getByRole("button", { name: "Mulai", exact: true }).click();

		await page.getByRole("radio", { name: "36 cm" }).click();
		await page.getByRole("button", { name: "Ragu-ragu" }).click();
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		// The answer must be saved while typing, without leaving the field.
		await page.getByRole("textbox", { name: "Jawaban" }).pressSequentially("60");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();

		await page.reload();
		await page.getByRole("button", { name: "Mulai", exact: true }).click();
		await expect(page.getByRole("radio", { name: "36 cm" })).toBeChecked();
		await expect(page.getByRole("button", { name: "Ragu-ragu" })).toHaveAttribute("aria-pressed", "true");
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		await expect(page.getByRole("textbox", { name: "Jawaban" })).toHaveValue("60");

		// An answer the server never received must survive a reload and then be sent.
		await page.route("**/rpc/tryout/saveAnswer", (route) => route.abort());
		await page.getByRole("textbox", { name: "Jawaban" }).fill("60 cm");
		await page.reload();
		await page.unroute("**/rpc/tryout/saveAnswer");
		await page.getByRole("button", { name: "Mulai", exact: true }).click();
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		await expect(page.getByRole("textbox", { name: "Jawaban" })).toHaveValue("60 cm");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();
		await page.getByRole("textbox", { name: "Jawaban" }).fill("60");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();

		await page.getByRole("button", { name: "Selesai" }).click();
		await page.getByRole("button", { name: "Ya, selesaikan" }).click();
		await page.getByRole("button", { name: "Mulai sekarang" }).click();

		await page.getByRole("radio", { name: "Fotosintesis" }).click();
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		await page.getByRole("radio", { name: "Merkurius" }).click();
		await page.getByRole("button", { name: "Selesai" }).click();
		await page.getByRole("button", { name: "Ya, selesaikan" }).click();

		await expect(page).toHaveURL(/\/tryout\/results\/\d+/);
		await expect(page.getByRole("heading", { name: "Berikut Hasil Tryoutmu!" })).toBeVisible();
		await expect(page.getByText("/ 100")).toBeVisible();
		await expect(page.getByText("2 / 2 Benar").first()).toBeVisible();

		await page.getByRole("link", { name: "Lihat pembahasan Matematika SMP" }).first().click();
		await expect(page.getByRole("heading", { name: "Matematika SMP" })).toBeVisible();

		await page.goto("/tryout?level=tka&tab=ranking");
		await expect(page.getByText("Bimo Siswa UAT").first()).toBeVisible();
	});
});
