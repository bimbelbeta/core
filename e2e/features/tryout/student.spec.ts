import { expect, test } from "@playwright/test";
import { STORAGE_STATE_PATHS } from "../../fixtures/accounts";
import { createPublishedTryout } from "./data";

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
		await page.getByRole("alertdialog").getByRole("button", { name: "Mulai sekarang" }).click();

		await expect(page.getByText("Matematika SMP").first()).toBeVisible();
		await expect(page.getByText(/00:1[45]:\d\d/)).toBeVisible();

		await page.getByRole("radio", { name: "36 cm" }).click();
		await page.getByRole("button", { name: "Ragu-ragu" }).click();
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		// The answer must be saved while typing, without leaving the field.
		await page.getByRole("textbox", { name: "Jawaban" }).pressSequentially("60");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();

		// A reload returns to the question the student was on.
		await page.reload();
		await expect(page.getByRole("textbox", { name: "Jawaban" })).toHaveValue("60");
		await page.getByRole("button", { name: "Sebelumnya" }).click();
		await expect(page.getByRole("radio", { name: "36 cm" })).toBeChecked();
		await expect(page.getByRole("button", { name: "Ragu-ragu" })).toHaveAttribute("aria-pressed", "true");
		await page.getByRole("button", { name: "Selanjutnya" }).click();

		// An answer the server never received must survive a reload and then be sent.
		await page.route("**/rpc/tryout/saveAnswer", (route) => route.abort());
		await page.getByRole("textbox", { name: "Jawaban" }).fill("60 cm");
		await page.reload();
		await page.unroute("**/rpc/tryout/saveAnswer");
		await expect(page.getByRole("textbox", { name: "Jawaban" })).toHaveValue("60 cm");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();
		await page.getByRole("textbox", { name: "Jawaban" }).fill("60");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();

		await page.getByRole("button", { name: "Selesai" }).click();
		await page.getByRole("button", { name: "Selesaikan mapel TKA" }).click();
		await page.getByRole("button", { name: "Mulai sekarang" }).click();

		await page.getByRole("radio", { name: "Fotosintesis" }).click();
		await page.getByRole("button", { name: "Selanjutnya" }).click();
		await page.getByRole("radio", { name: "Merkurius" }).click();
		await page.getByRole("button", { name: "Selesai" }).click();
		await page.getByRole("button", { name: "Selesaikan tryout" }).click();

		await expect(page).toHaveURL(/\/tryout\/results\/\d+/);
		await expect(page.getByRole("heading", { name: /Tryout/, level: 1 })).toBeVisible();
		await expect(page.getByText("/ 100")).toBeVisible();
		await expect(page.getByText("2 / 2 benar").first()).toBeVisible();

		await page.getByRole("link", { name: "Lihat pembahasan Matematika SMP" }).first().click();
		await expect(page.getByRole("heading", { name: "Matematika SMP" })).toBeVisible();

		await page.goto("/tryout?level=tka&tab=ranking");
		await expect(page.getByText("Bimo Siswa UAT").first()).toBeVisible();
	});

	test("submits the answers when time runs out and lets the student finish the next subtest", async ({
		page,
		playwright,
	}) => {
		// The server owns the deadline, so this waits out the shortest subtest the app allows: 1 minute.
		test.setTimeout(120_000);
		const admin = await playwright.request.newContext({ storageState: STORAGE_STATE_PATHS.superadmin });
		const tryoutId = await createPublishedTryout(admin, "Tryout waktu habis", [
			{ name: "Subtest singkat", duration: 1, questionTexts: ["Soal sebelum waktu habis"] },
			{ name: "Subtest lanjutan", duration: 10, questionTexts: ["Soal setelah waktu habis"] },
		]);
		await admin.dispose();

		await page.goto(`/tryout/daftar-subtes/${tryoutId}`);
		await page.getByRole("button", { name: "Mulai", exact: true }).click();
		await page.getByRole("alertdialog").getByRole("button", { name: "Mulai sekarang" }).click();
		await expect(page.getByText("Soal sebelum waktu habis")).toBeVisible();
		await page.getByRole("textbox", { name: "Jawaban" }).fill("1");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();

		const timeUpDialog = page.getByRole("alertdialog").filter({ hasText: "Waktu habis" });
		await expect(timeUpDialog).toBeVisible({ timeout: 75_000 });
		await timeUpDialog.getByRole("button", { name: "Subtest berikutnya" }).click();
		await page.getByRole("button", { name: "Mulai sekarang" }).click();

		await expect(page.getByText("Soal setelah waktu habis")).toBeVisible();
		await page.getByRole("textbox", { name: "Jawaban" }).fill("1");
		await expect(page.getByText("Tersimpan", { exact: true })).toBeVisible();
		await page.getByRole("button", { name: "Selesai" }).click();
		await page.getByRole("button", { name: "Selesaikan tryout" }).click();

		await expect(page).toHaveURL(/\/tryout\/results\/\d+/);
		await expect(page.getByRole("row", { name: "Subtest singkat 1.000" })).toBeVisible();
		await expect(page.getByRole("row", { name: "Subtest lanjutan 1.000" })).toBeVisible();
	});
});
