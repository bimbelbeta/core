import { asc } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PgTable } from "drizzle-orm/pg-core";
import {
	contentItem,
	contentPracticeQuestions,
	noteMaterial,
	recentContentView,
	subject,
	userProgress,
	videoMaterial,
} from "@/schema/subject";

const UTBK_DATA = [
	{
		name: "Kemampuan Penalaran Umum",
		shortName: "PU",
		description: "Mengukur kemampuan berpikir logis, analitis, dan kritis melalui penalaran deduktif dan induktif.",
		order: 1,
		category: "utbk" as const,
	},
	{
		name: "Pengetahuan dan Pemahaman Umum",
		shortName: "PPU",
		description: "Mengukur kemampuan memahami dan menganalisis informasi dari berbagai teks dan konteks.",
		order: 2,
		category: "utbk" as const,
	},
	{
		name: "Kemampuan Memahami Bacaan dan Menulis",
		shortName: "PBM",
		description: "Mengukur kemampuan memahami isi bacaan, menemukan ide pokok, dan menyusun kalimat yang efektif.",
		order: 3,
		category: "utbk" as const,
	},
	{
		name: "Pengetahuan Kuantitatif",
		shortName: "PK",
		description: "Mengukur kemampuan menggunakan konsep matematika dasar dan penalaran numerik.",
		order: 4,
		category: "utbk" as const,
	},
	{
		name: "Literasi dalam Bahasa Indonesia",
		shortName: "LBI",
		description: "Mengukur kemampuan memahami, menganalisis, dan mengevaluasi teks berbahasa Indonesia.",
		order: 5,
		category: "utbk" as const,
	},
	{
		name: "Literasi dalam Bahasa Inggris",
		shortName: "LBing",
		description: "Mengukur kemampuan memahami dan menganalisis teks berbahasa Inggris.",
		order: 6,
		category: "utbk" as const,
	},
	{
		name: "Penalaran Matematika",
		shortName: "PM",
		description: "Mengukur kemampuan penalaran dan pemecahan masalah menggunakan konsep matematika tingkat lanjut.",
		order: 7,
		category: "utbk" as const,
	},
];

const SD_DATA = [
	{
		name: "Matematika SD",
		shortName: "MTK-SD",
		description: "Materi matematika untuk siswa Sekolah Dasar.",
		order: 1,
		category: "sd" as const,
		gradeLevel: 6,
	},
	{
		name: "Bahasa Indonesia SD",
		shortName: "BINDO-SD",
		description: "Materi bahasa Indonesia untuk siswa Sekolah Dasar.",
		order: 2,
		category: "sd" as const,
		gradeLevel: 5,
	},
	{
		name: "Ilmu Pengetahuan Alam SD",
		shortName: "IPA-SD",
		description: "Materi IPA untuk siswa Sekolah Dasar.",
		order: 3,
		category: "sd" as const,
		gradeLevel: 6,
	},
	{
		name: "Ilmu Pengetahuan Sosial SD",
		shortName: "IPS-SD",
		description: "Materi IPS untuk siswa Sekolah Dasar.",
		order: 4,
		category: "sd" as const,
		gradeLevel: 5,
	},
];

const SMP_DATA = [
	{
		name: "Matematika SMP",
		shortName: "MTK-SMP",
		description: "Materi matematika untuk siswa Sekolah Menengah Pertama.",
		order: 1,
		category: "smp" as const,
		gradeLevel: 9,
	},
	{
		name: "Bahasa Indonesia SMP",
		shortName: "BINDO-SMP",
		description: "Materi bahasa Indonesia untuk siswa Sekolah Menengah Pertama.",
		order: 2,
		category: "smp" as const,
		gradeLevel: 8,
	},
	{
		name: "Bahasa Inggris SMP",
		shortName: "BING-SMP",
		description: "Materi bahasa Inggris untuk siswa Sekolah Menengah Pertama.",
		order: 3,
		category: "smp" as const,
		gradeLevel: 9,
	},
	{
		name: "Ilmu Pengetahuan Alam SMP",
		shortName: "IPA-SMP",
		description: "Materi IPA untuk siswa Sekolah Menengah Pertama.",
		order: 4,
		category: "smp" as const,
		gradeLevel: 8,
	},
	{
		name: "Ilmu Pengetahuan Sosial SMP",
		shortName: "IPS-SMP",
		description: "Materi IPS untuk siswa Sekolah Menengah Pertama.",
		order: 5,
		category: "smp" as const,
		gradeLevel: 9,
	},
];

const SMA_DATA = [
	{
		name: "Matematika SMA",
		shortName: "MTK-SMA",
		description: "Materi matematika untuk siswa Sekolah Menengah Atas.",
		order: 1,
		category: "sma" as const,
		gradeLevel: 12,
	},
	{
		name: "Bahasa Indonesia SMA",
		shortName: "BINDO-SMA",
		description: "Materi bahasa Indonesia untuk siswa Sekolah Menengah Atas.",
		order: 2,
		category: "sma" as const,
		gradeLevel: 11,
	},
	{
		name: "Bahasa Inggris SMA",
		shortName: "BING-SMA",
		description: "Materi bahasa Inggris untuk siswa Sekolah Menengah Atas.",
		order: 3,
		category: "sma" as const,
		gradeLevel: 12,
	},
	{
		name: "Fisika SMA",
		shortName: "FISIKA-SMA",
		description: "Materi fisika untuk siswa Sekolah Menengah Atas.",
		order: 4,
		category: "sma" as const,
		gradeLevel: 11,
	},
	{
		name: "Kimia SMA",
		shortName: "KIMIA-SMA",
		description: "Materi kimia untuk siswa Sekolah Menengah Atas.",
		order: 5,
		category: "sma" as const,
		gradeLevel: 11,
	},
	{
		name: "Biologi SMA",
		shortName: "BIO-SMA",
		description: "Materi biologi untuk siswa Sekolah Menengah Atas.",
		order: 6,
		category: "sma" as const,
		gradeLevel: 12,
	},
	{
		name: "Ekonomi SMA",
		shortName: "EKONOMI-SMA",
		description: "Materi ekonomi untuk siswa Sekolah Menengah Atas.",
		order: 7,
		category: "sma" as const,
		gradeLevel: 10,
	},
	{
		name: "Sosiologi SMA",
		shortName: "SOSIOLOGI-SMA",
		description: "Materi sosiologi untuk siswa Sekolah Menengah Atas.",
		order: 8,
		category: "sma" as const,
		gradeLevel: 10,
	},
	{
		name: "Sejarah SMA",
		shortName: "SEJARAH-SMA",
		description: "Materi sejarah untuk siswa Sekolah Menengah Atas.",
		order: 9,
		category: "sma" as const,
		gradeLevel: 11,
	},
	{
		name: "Geografi SMA",
		shortName: "GEOGRAFI-SMA",
		description: "Materi geografi untuk siswa Sekolah Menengah Atas.",
		order: 10,
		category: "sma" as const,
		gradeLevel: 10,
	},
];

const SUBJECT_DATA = [...UTBK_DATA, ...SD_DATA, ...SMP_DATA, ...SMA_DATA];

async function clearTable(db: NodePgDatabase, table: PgTable, name: string) {
	try {
		await db.delete(table);
	} catch {
		console.log(`${name} table not found, skipping clear`);
	}
}

export async function clearSubtest(db: NodePgDatabase) {
	await clearTable(db, userProgress, "user_progress");
	await clearTable(db, recentContentView, "recent_content_view");
	await clearTable(db, videoMaterial, "video_material");
	await clearTable(db, noteMaterial, "note_material");
	await clearTable(db, contentItem, "content_item");
	await clearTable(db, subject, "subject");
}

export async function seedSubtest(db: NodePgDatabase) {
	await db.transaction(async (tx) => {
		const insertedSubjects = await tx.insert(subject).values(SUBJECT_DATA).returning({
			id: subject.id,
			name: subject.name,
			shortName: subject.shortName,
			category: subject.category,
		});

		console.log(`Subject: ${insertedSubjects.length} created`);
		console.log(`  - UTBK: ${insertedSubjects.filter((subject) => subject.category === "utbk").length}`);
		console.log(`  - SD: ${insertedSubjects.filter((subject) => subject.category === "sd").length}`);
		console.log(`  - SMP: ${insertedSubjects.filter((subject) => subject.category === "smp").length}`);
		console.log(`  - SMA: ${insertedSubjects.filter((subject) => subject.category === "sma").length}`);
	});
}

const DEFAULT_VIDEO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

const heading = (level: number, text: string) => ({
	type: "heading",
	attrs: { level },
	content: [{ type: "text", text }],
});
const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const ul = (items: string[]) => ({
	type: "bulletList",
	content: items.map((text) => ({ type: "listItem", content: [paragraph(text)] })),
});
const doc = (...content: Record<string, unknown>[]) => ({ type: "doc", content });

const CONTENT_DATA = [
	{
		subjectId: 1,
		title: "Pengantar Penalaran Deduktif",
		order: 1,
		noteContent: doc(
			heading(1, "Penalaran Deduktif"),
			paragraph(
				"Penalaran deduktif adalah proses penalaran yang bergerak dari pernyataan umum ke pernyataan khusus. Metode ini sering disebut sebagai pendekatan top-down.",
			),
			heading(2, "Ciri-ciri Penalaran Deduktif"),
			ul([
				"Dimulai dari prinsip atau hukum umum",
				"Menuju kesimpulan yang lebih spesifik",
				"Menggunakan silogisme sebagai dasar penalaran",
			]),
			heading(2, "Contoh Penalaran Deduktif"),
			paragraph(
				"Semua manusia akan mati (premis mayor). Socrates adalah manusia (premis minor). Therefore, Socrates akan mati (kesimpulan).",
			),
		),
	},
	{
		subjectId: 1,
		title: "Penalaran Induktif",
		order: 2,
		noteContent: doc(
			heading(1, "Penalaran Induktif"),
			paragraph(
				"Penalaran induktif adalah proses penalaran yang bergerak dari pernyataan khusus ke pernyataan umum. Metode ini sering disebut sebagai pendekatan bottom-up.",
			),
			heading(2, "Ciri-ciri Penalaran Induktif"),
			ul([
				"Dimulai dari fakta-fakta khusus",
				"Menuju kesimpulan yang bersifat umum",
				"Kesimpulan bersifat probabilistik (tidak pasti)",
			]),
			heading(2, "Contoh Penalaran Induktif"),
			paragraph(
				"Burung elang terbang, burung pipit terbang, burung gagak terbang. Therefore, semua burung dapat terbang (kesimpulan yang tidak selalu benar).",
			),
		),
	},
	{
		subjectId: 1,
		title: "Logika dan Himpunan",
		order: 3,
		noteContent: doc(
			heading(1, "Logika dan Himpunan"),
			paragraph(
				"Himpunan adalah kumpulan objek yang memiliki definisi yang jelas. Dalam penalaran, himpunan digunakan untuk mengklasifikasikan dan mengorganisir informasi.",
			),
			heading(2, "Operasi Himpunan"),
			ul([
				"Irisan (∩): Elemen yang dimiliki kedua himpunan",
				"Gabungan (∪): Elemen yang dimiliki minimal satu himpunan",
				"Komplemen (A^c): Elemen yang tidak dimiliki himpunan",
			]),
			heading(2, "Penerapan dalam Penalaran"),
			paragraph(
				"Konsep himpunan sering digunakan dalam soal penalaran untuk menguji kemampuan logika dan kemampuan membedakan kategori.",
			),
		),
	},
	{
		subjectId: 1,
		title: "Pola Bilangan dan Deret",
		order: 4,
		noteContent: doc(
			heading(1, "Pola Bilangan dan Deret"),
			paragraph(
				"Pola bilangan adalah susunan bilangan yang mengikuti aturan tertentu. Deret adalah penjumlahan dari urutan bilangan.",
			),
			heading(2, "Jenis-jenis Pola Bilangan"),
			ul([
				"Pola bilangan ganjil: 1, 3, 5, 7, 9, ...",
				"Pola bilangan genap: 2, 4, 6, 8, 10, ...",
				"Pola bilangan segitiga: 1, 3, 6, 10, 15, ...",
				"Pola bilangan kuadrat: 1, 4, 9, 16, 25, ...",
			]),
		),
	},
	{
		subjectId: 1,
		title: "Analogi Verbal",
		order: 5,
		noteContent: doc(
			heading(1, "Analogi Verbal"),
			paragraph(
				"Analogi verbal adalah hubungan kemiripan antara dua pasang kata yang memiliki pola atau relasi yang sama.",
			),
			heading(2, "Jenis-jenis Relasi"),
			ul([
				"Sinonim: Kata yang memiliki makna sama",
				"Antonim: Kata yang memiliki makna berlawanan",
				"Bagian-keseluruhan: Hubungan bagian dengan keseluruhan",
				"Sebab-akibat: Hubungan kausal antara dua hal",
			]),
		),
	},
	{
		subjectId: 4,
		title: "Aritmatika Dasar",
		order: 1,
		noteContent: doc(
			heading(1, "Aritmatika Dasar"),
			paragraph("Aritmatika mencakup operasi dasar matematika: penjumlahan, pengurangan, perkalian, dan pembagian."),
			heading(2, "Sifat-sifat Operasi"),
			ul([
				"Komutatif: a + b = b + a",
				"Asosiatif: (a + b) + c = a + (b + c)",
				"Distributif: a × (b + c) = (a × b) + (a × c)",
			]),
		),
	},
	{
		subjectId: 4,
		title: "Perbandingan dan Proporsi",
		order: 2,
		noteContent: doc(
			heading(1, "Perbandingan dan Proporsi"),
			paragraph(
				"Perbandingan adalah hubungan antara dua atau lebih kuantitas. Proporsi adalah pernyataan bahwa dua perbandingan adalah sama.",
			),
			heading(2, "Jenis Perbandingan"),
			ul(["Perbandingan senilai: Jika x naik, y naik", "Perbandingan berbalik nilai: Jika x naik, y turun"]),
		),
	},
	{
		subjectId: 4,
		title: "Statistika Dasar",
		order: 3,
		noteContent: doc(
			heading(1, "Statistika Dasar"),
			paragraph("Statistika adalah ilmu yang mempelajari pengumpulan, pengolahan, analisis, dan interpretasi data."),
			heading(2, "Ukuran Pemusatan Data"),
			ul([
				"Mean (rata-rata): Jumlah data dibagi banyaknya data",
				"Median: Nilai tengah setelah data diurutkan",
				"Modus: Nilai yang paling sering muncul",
			]),
		),
	},
	{
		subjectId: 8,
		title: "Operasi Hitung Bilangan Bulat",
		order: 1,
		noteContent: doc(
			heading(1, "Operasi Hitung Bilangan Bulat"),
			paragraph(
				"Bilangan bulat terdiri dari bilangan positif, negatif, dan nol. Kita dapat melakukan berbagai operasi hitung dengan bilangan bulat.",
			),
			heading(2, "Aturan Penjumlahan dan Pengurangan"),
			ul([
				"Positif + Positif = Positif",
				"Negatif + Negatif = Negatif",
				"Positif + Negatif = Selisih (tanda mengikuti yang lebih besar)",
			]),
		),
	},
	{
		subjectId: 8,
		title: "Pecahan dan Desimal",
		order: 2,
		noteContent: doc(
			heading(1, "Pecahan dan Desimal"),
			paragraph(
				"Pecahan adalah bilangan yang menunjukkan bagian dari keseluruhan. Desimal adalah cara lain untuk menuliskan pecahan.",
			),
			heading(2, "Jenis-jenis Pecahan"),
			ul([
				"Pecahan biasa: pembilang < penyebut",
				"Pecahan campuran: bilangan bulat + pecahan",
				"Pecahan desimal: ditulis dengan koma",
			]),
		),
	},
	{
		subjectId: 8,
		title: "Geometri Bangun Datar",
		order: 3,
		noteContent: doc(
			heading(1, "Geometri Bangun Datar"),
			paragraph("Bangun datar adalah bangun dua dimensi yang memiliki panjang dan lebar."),
			heading(2, "Macam-macam Bangun Datar"),
			ul([
				"Persegi: 4 sisi sama panjang, 4 sudut siku-siku",
				"Persegi panjang: sisi berhadapan sama panjang, 4 sudut siku-siku",
				"Segitiga: 3 sisi, 3 sudut",
				"Lingkaran: kurva tertutup dengan jarak sama ke titik pusat",
			]),
		),
	},
	{
		subjectId: 12,
		title: "Aljabar dan Persamaan Linear",
		order: 1,
		noteContent: doc(
			heading(1, "Aljabar dan Persamaan Linear"),
			paragraph(
				"Aljabar adalah cabang matematika yang menggunakan huruf untuk mewakili bilangan. Persamaan linear adalah persamaan dengan pangkat tertinggi 1.",
			),
			heading(2, "Bentuk Umum Persamaan Linear"),
			paragraph("Persamaan linear satu variabel: ax + b = 0"),
			paragraph("Persamaan linear dua variabel: ax + by = c"),
		),
	},
	{
		subjectId: 12,
		title: "Pythagoras dan Teorema Pythagoras",
		order: 2,
		noteContent: doc(
			heading(1, "Teorema Pythagoras"),
			paragraph(
				"Teorema Pythagoras menyatakan bahwa pada segitiga siku-siku, kuadrat sisi miring sama dengan jumlah kuadrat kedua sisi lainnya.",
			),
			heading(2, "Rumus Pythagoras"),
			paragraph("c² = a² + b²"),
			paragraph("Di mana c adalah sisi miring (hipotenusa), a dan b adalah sisi-sisi lainnya."),
		),
	},
	{
		subjectId: 17,
		title: "Fungsi dan Grafik",
		order: 1,
		noteContent: doc(
			heading(1, "Fungsi dan Grafik"),
			paragraph("Fungsi adalah relasi yang memetakan setiap anggota domain ke tepat satu anggota kodomain."),
			heading(2, "Jenis-jenis Fungsi"),
			ul([
				"Fungsi linear: f(x) = ax + b",
				"Fungsi kuadrat: f(x) = ax² + bx + c",
				"Fungsi eksponen: f(x) = aˣ",
				"Fungsi logaritma: f(x) = ᵃlog x",
			]),
		),
	},
	{
		subjectId: 17,
		title: "Trigonometri",
		order: 2,
		noteContent: doc(
			heading(1, "Trigonometri"),
			paragraph(
				"Trigonometri adalah cabang matematika yang mempelajari hubungan antara sudut dan sisi dalam segitiga.",
			),
			heading(2, "Perbandingan Trigonometri"),
			ul(["sin α = depan / miring", "cos α = samping / miring", "tan α = depan / samping"]),
		),
	},
	{
		subjectId: 17,
		title: "Limit Fungsi",
		order: 3,
		noteContent: doc(
			heading(1, "Limit Fungsi"),
			paragraph("Limit adalah nilai yang didekati suatu fungsi ketika variabelnya mendekati suatu nilai tertentu."),
			heading(2, "Sifat-sifat Limit"),
			ul([
				"Limit jumlah = jumlah limit",
				"Limit selisih = selisih limit",
				"Limit kali = kali limit",
				"Limit bagi = bagi limit (penyebut ≠ 0)",
			]),
		),
	},
	{
		subjectId: 20,
		title: "Gerak Lurus",
		order: 1,
		noteContent: doc(
			heading(1, "Gerak Lurus"),
			paragraph("Gerak lurus adalah gerak benda pada lintasan garis lurus."),
			heading(2, "Jenis Gerak Lurus"),
			ul([
				"GLB (Gerak Lurus Beraturan): kecepatan konstan",
				"GLBB (Gerak Lurus Berubah Beraturan): percepatan konstan",
			]),
			heading(2, "Rumus-rumus Penting"),
			paragraph("v = s/t (kecepatan = jarak/waktu)"),
			paragraph("a = Δv/t (percepatan = perubahan kecepatan/waktu)"),
		),
	},
	{
		subjectId: 20,
		title: "Hukum Newton",
		order: 2,
		noteContent: doc(
			heading(1, "Hukum Newton"),
			paragraph("Hukum Newton menjelaskan hubungan antara gaya, massa, dan percepatan benda."),
			heading(2, "Tiga Hukum Newton"),
			ul([
				"Hukum I (Inersia): Benda diam tetap diam, benda bergerak tetap bergerak dengan kecepatan konstan jika tidak ada gaya luar",
				"Hukum II: F = m × a (gaya = massa × percepatan)",
				"Hukum III (Aksi-Reaksi): Setiap aksi memiliki reaksi yang sama besar tetapi berlawanan arah",
			]),
		),
	},
];

export async function clearContent(db: NodePgDatabase) {
	await clearTable(db, userProgress, "user_progress");
	await clearTable(db, recentContentView, "recent_content_view");
	await clearTable(db, contentPracticeQuestions, "content_practice_questions");
	await clearTable(db, videoMaterial, "video_material");
	await clearTable(db, noteMaterial, "note_material");
	await clearTable(db, contentItem, "content_item");
}

export async function seedContent(db: NodePgDatabase) {
	const subjects = await db.select({ id: subject.id }).from(subject).orderBy(asc(subject.id));
	const resolvedContents = CONTENT_DATA.flatMap((content) => {
		const target = subjects[content.subjectId - 1];
		return target ? [{ ...content, resolvedSubjectId: target.id }] : [];
	});

	await db.transaction(async (tx) => {
		const insertedContents = await tx
			.insert(contentItem)
			.values(
				resolvedContents.map((content) => ({
					subjectId: content.resolvedSubjectId,
					title: content.title,
					order: content.order,
				})),
			)
			.returning({
				id: contentItem.id,
				subjectId: contentItem.subjectId,
				title: contentItem.title,
			});

		console.log(`Content: ${insertedContents.length} created`);

		for (const content of insertedContents) {
			const sourceContent = resolvedContents.find(
				(resolvedContent) =>
					resolvedContent.title === content.title && resolvedContent.resolvedSubjectId === content.subjectId,
			);
			if (!sourceContent) continue;

			await tx.insert(videoMaterial).values({
				contentItemId: content.id,
				videoUrl: DEFAULT_VIDEO_URL,
				content: {},
			});

			await tx.insert(noteMaterial).values({
				contentItemId: content.id,
				content: sourceContent.noteContent,
			});

			console.log(`  - ${content.title}: video + notes created`);
		}

		console.log("Content seed completed!");
	});
}
