import { oc as orpcContract } from "@orpc/contract";

export const oc = orpcContract.errors({
	NOT_FOUND: { message: "Data tidak ditemukan." },
	UNAUTHORIZED: { message: "Kamu harus masuk dulu untuk membuka ini." },
	BAD_REQUEST: { message: "Permintaan tidak dapat diproses. Periksa isianmu lalu coba lagi." },
	UNPROCESSABLE_CONTENT: { message: "Permintaan tidak dapat diproses." },
	INTERNAL_SERVER_ERROR: { message: "Terjadi kesalahan di sistem kami. Coba lagi." },
	FORBIDDEN: { message: "Kamu tidak punya akses untuk melakukan ini." },
	TOO_MANY_REQUESTS: { message: "Terlalu banyak permintaan. Coba lagi nanti." },
});
