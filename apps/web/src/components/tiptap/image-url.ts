export type ImageUrlResult = { ok: true; url: string } | { ok: false; error: string };

const ENCODED_HTTP_SCHEME = /^https?%3A%2F%2F/i;
const GOOGLE_DRIVE_FILE_PATH = /\/file\/d\/([^/]+)/;

function tryDecodePercentEncodedUrl(candidate: string) {
	if (!ENCODED_HTTP_SCHEME.test(candidate)) {
		return candidate;
	}
	try {
		return decodeURIComponent(candidate);
	} catch {
		return candidate;
	}
}

function tryParseUrl(value: string) {
	try {
		return new URL(value);
	} catch {
		return null;
	}
}

function extractGoogleDriveId(parsed: URL) {
	if (parsed.hostname !== "drive.google.com") {
		return null;
	}
	const fileMatch = parsed.pathname.match(GOOGLE_DRIVE_FILE_PATH);
	if (fileMatch?.[1]) {
		return fileMatch[1];
	}
	if (parsed.pathname === "/open" || parsed.pathname === "/uc" || parsed.pathname === "/thumbnail") {
		return parsed.searchParams.get("id");
	}
	return null;
}

export function normalizeImageUrl(raw: string): ImageUrlResult {
	const cleaned = raw
		.trim()
		.replaceAll(/^["'<]+|["'>]+$/g, "")
		.trim()
		.replace(/^imgurl=/i, "");

	if (!cleaned) {
		return { ok: false, error: "Masukkan URL gambar terlebih dahulu." };
	}

	const decoded = tryDecodePercentEncodedUrl(cleaned);
	let parsed = tryParseUrl(decoded);
	if (!parsed) {
		return {
			ok: false,
			error: "Format URL tidak valid. Gunakan tautan lengkap yang diawali https://.",
		};
	}

	const imgUrlParam = parsed.searchParams.get("imgurl");
	if (imgUrlParam) {
		const extracted = tryParseUrl(tryDecodePercentEncodedUrl(imgUrlParam.trim()));
		if (!extracted) {
			return {
				ok: false,
				error: "Tautan gambar di dalam parameter imgurl tidak valid.",
			};
		}
		parsed = extracted;
	}

	if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
		return { ok: false, error: "URL gambar harus diawali https:// atau http://." };
	}

	const driveId = extractGoogleDriveId(parsed);
	if (driveId) {
		return {
			ok: true,
			url: `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w2000`,
		};
	}

	return { ok: true, url: parsed.toString() };
}

export function probeImageUrl(url: string, timeoutMs = 10_000): Promise<ImageUrlResult> {
	return new Promise((resolve) => {
		const img = new window.Image();
		let settled = false;

		const finish = (result: ImageUrlResult) => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			img.onload = null;
			img.onerror = null;
			resolve(result);
		};

		const timer = window.setTimeout(() => {
			img.src = "";
			finish({
				ok: false,
				error: "Gambar terlalu lama dimuat. Pastikan tautan dapat diakses publik.",
			});
		}, timeoutMs);

		img.referrerPolicy = "no-referrer";
		img.onload = () => {
			if (img.naturalWidth > 0) {
				finish({ ok: true, url });
				return;
			}
			finish({
				ok: false,
				error: "Tautan tidak menghasilkan gambar yang valid.",
			});
		};
		img.onerror = () => {
			finish({
				ok: false,
				error:
					"Gambar gagal dimuat. Pastikan tautan mengarah langsung ke file gambar publik dan query parameter tidak terpotong.",
			});
		};
		img.src = url;
	});
}
