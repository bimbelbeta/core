export function generateResetPasswordEmail(userName: string, url: string, _token: string): string {
	const name = Bun.escapeHTML(userName);
	const link = Bun.escapeHTML(url);
	return `
          <div style="font-family: sans-serif; line-height: 1.5; color: #333;">
            <h2>Halo ${name},</h2>
            <p>Kami menerima permintaan untuk mengatur ulang password akun Bimbel Beta kamu. Pilih tombol di bawah untuk membuat password baru:</p>
            <div style="margin: 20px 0;">
              <a href="${link}" style="background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Atur ulang password
              </a>
            </div>
            <p>Jika tombol di atas tidak berfungsi, salin dan tempel tautan ini ke browser kamu:</p>
            <p style="word-break: break-all; color: #666;">${link}</p>
            <p>Jika kamu tidak meminta perubahan ini, abaikan email ini. Password kamu tetap sama selama tautan di atas tidak digunakan.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 0.8em; color: #888;">&copy; 2026 Bimbel Beta. Semua hak dilindungi undang-undang.</p>
          </div>
        `;
}
