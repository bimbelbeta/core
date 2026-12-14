import { describe, expect, test } from "bun:test";
import { generateResetPasswordEmail } from "./reset-password";

describe("generateResetPasswordEmail", () => {
	test("renders a user-chosen name as text, not markup", () => {
		const html = generateResetPasswordEmail(
			'<a href="https://evil.example">Klik di sini</a>',
			"https://bimbelbeta.com/reset",
			"token",
		);

		expect(html).not.toContain('<a href="https://evil.example">');
		expect(html).toContain("Halo &lt;a href=&quot;https://evil.example&quot;&gt;Klik di sini&lt;/a&gt;,");
	});

	test("keeps the reset link usable inside the href attribute", () => {
		const html = generateResetPasswordEmail("Budi", 'https://bimbelbeta.com/reset?a=1&b="x"', "token");

		expect(html).toContain('href="https://bimbelbeta.com/reset?a=1&amp;b=&quot;x&quot;"');
	});
});
