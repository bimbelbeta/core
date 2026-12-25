import { configure } from "arktype/config";

configure({
	keywords: {
		"string.email": {
			description: "alamat email yang valid",
		},
	},
	domain: { message: "Wajib diisi" },
	minLength: { message: ({ expected }) => (expected === "non-empty" ? "Wajib diisi" : "Terlalu pendek") },
	min: { message: "Angka terlalu kecil" },
	union: { message: "Isi tidak valid" },
});
