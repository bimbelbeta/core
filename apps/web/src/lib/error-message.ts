import { ORPCError } from "@orpc/client";

const CONNECTION_FAILED = "Koneksi bermasalah. Periksa internet lalu coba lagi.";
const RATE_LIMITED = "Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.";
const INVALID_INPUT = "Ada data yang tidak sesuai. Periksa isian lalu coba lagi.";
const REQUEST_FAILED = "Permintaan gagal diproses. Coba lagi beberapa saat.";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email sudah terdaftar. Gunakan email yang lain.",
	VALIDATION_ERROR: INVALID_INPUT,
	INVALID_PASSWORD: "Password saat ini salah.",
	CREDENTIAL_ACCOUNT_NOT_FOUND: "Akun ini masuk menggunakan Google dan belum memiliki password.",
	PASSWORD_TOO_LONG: "Password maksimal 128 karakter.",
	INVALID_TOKEN: "Link reset password tidak valid atau sudah kedaluwarsa. Minta link baru.",
	UNAUTHORIZED: "Sesi kamu sudah berakhir. Masuk lagi untuk melanjutkan.",
};

/**
 * Turns an error from an API call into a message for the user.
 *
 * `defined` alone does not mean our API wrote the message: oRPC also sets it on its own English errors. Input
 * validation and rate limiting carry `data`, which our errors never do; output validation is only told apart by its text.
 */
export function getErrorMessage(error: unknown): string {
	if (!(error instanceof ORPCError)) return CONNECTION_FAILED;
	if (error.status === 429) return RATE_LIMITED;
	if (!error.defined || error.message === "Output validation failed") return REQUEST_FAILED;
	return error.data === undefined ? error.message : INVALID_INPUT;
}

/** Turns a better-auth error into a message for the user. Only the messages our own auth hooks write have no code. */
export function getAuthErrorMessage(
	{ status, code, message }: { status?: number; code?: string; message?: string },
	options?: { viaEmail?: boolean },
) {
	if (!status) return CONNECTION_FAILED;
	if (status === 429) return RATE_LIMITED;
	if (status >= 500) return REQUEST_FAILED;
	if (options?.viaEmail !== undefined) {
		if (options.viaEmail && (status === 400 || status === 401)) {
			return "Email atau password salah. Periksa lagi lalu coba masuk.";
		}
		if (!options.viaEmail && (status === 400 || status === 401 || status === 422)) {
			return "Username atau password salah. Coba masuk dengan email.";
		}
	}
	if (code) return AUTH_ERROR_MESSAGES[code] ?? REQUEST_FAILED;
	return status === 400 && message ? message : REQUEST_FAILED;
}
