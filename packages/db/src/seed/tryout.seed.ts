import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { question, questionChoice } from "@/schema/question";
import {
	tryout,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@/schema/tryout";

const TRYOUT_DATA = {
	title: "Tryout UTBK SNBT 2025",
	description: "Simulasi ujian tulis berbasis komputer untuk seleksi nasional berbasis tes",
	category: "utbk" as const,
	duration: 95,
	status: "published" as const,
};

const SUBTEST_DATA = [
	{ name: "Penalaran Umum", duration: 25, order: 1 },
	{ name: "Literasi Bahasa Indonesia", duration: 25, order: 2 },
	{ name: "Literasi Bahasa Inggris", duration: 20, order: 3 },
	{ name: "Penalaran Matematika", duration: 25, order: 4 },
];

const CODES = ["A", "B", "C", "D"] as const;
const makeChoices = (items: string[], correct: number[]) =>
	items.map((content, idx) => ({ code: CODES[idx] ?? String(idx), content, isCorrect: correct.includes(idx) }));
const mc = (content: string, choices: string[], correct: number) => ({
	content,
	type: "multiple_choice" as const,
	choices: makeChoices(choices, [correct]),
});
const mcc = (content: string, choices: string[], correct: number[]) => ({
	content,
	type: "multiple_choice_complex" as const,
	choices: makeChoices(choices, correct),
});
const essay = (content: string, essayCorrectAnswer: string) => ({
	content,
	type: "essay" as const,
	essayCorrectAnswer,
	choices: makeChoices([], []),
});

const QUESTION_DATA = [
	{
		subtestName: "Penalaran Umum",
		questions: [
			mc(
				"Semua mahasiswa memiliki kartu mahasiswa. Ali adalah mahasiswa.",
				[
					"Ali memiliki kartu mahasiswa",
					"Ali tidak memiliki kartu mahasiswa",
					"Kartu mahasiswa Ali hilang",
					"Ali bukan mahasiswa",
				],
				0,
			),
			mc(
				"Jika hujan, maka jalan basah. Jalan tidak basah.",
				["Hujan", "Tidak hujan", "Jalan basah", "Tidak ada kesimpulan"],
				1,
			),
			mc(
				"Segitiga memiliki 3 sisi. Bangun X memiliki 3 sisi.",
				["X adalah segitiga", "X bukan segitiga", "X memiliki 4 sisi", "Tidak dapat ditentukan"],
				0,
			),
			mc(
				"Beberapa burung bisa terbang. Penguin adalah burung.",
				["Penguin bisa terbang", "Penguin tidak bisa terbang", "Tidak dapat ditentukan", "Semua burung bisa terbang"],
				2,
			),
			mc("Jika x > 5 dan y < 3, maka...", ["x > y", "y < x", "x < y", "x = y"], 1),
			mcc(
				"Manakah pernyataan berikut yang bernilai benar?",
				["2 + 2 = 4", "3 + 3 = 7", "5 × 2 = 10", "10 ÷ 2 = 3"],
				[0, 2],
			),
		],
	},
	{
		subtestName: "Literasi Bahasa Indonesia",
		questions: [
			mc(
				"Bacalah paragraf berikut: 'Indonesia merupakan negara kepulauan terbesar di dunia. Dengan lebih dari 17.000 pulau, Indonesia memiliki kekayaan alam yang melimpah.' Ide utama paragraf tersebut adalah...",
				[
					"Jumlah pulau Indonesia",
					"Kekayaan alam Indonesia",
					"Indonesia sebagai negara kepulauan",
					"Keunikan geografis Indonesia",
				],
				2,
			),
			mc(
				"Kata 'mengembangkan' dalam kalimat 'Pemerintah mengembangkan program pendidikan' memiliki makna...",
				["Membesarkan", "Menambah atau memperluas", "Menciptakan", "Mengatur"],
				1,
			),
			mc("Penulisan kata yang benar adalah...", ["Auto biography", "Autobiografi", "Oto biografi", "Otto biografi"], 1),
			mc(
				"Kalimat yang efektif adalah...",
				[
					"Karena hujan turun dengan lebat, maka saya tidak jadi keluar.",
					"Saya tidak jadi keluar karena hujan turun dengan lebat.",
					"Hujan turun dengan lebat, akibatnya saya tidak jadi keluar.",
					"Saya tidak jadi keluar, karena hujan turun dengan lebat.",
				],
				1,
			),
			mc("Sinonim dari kata 'optimal' adalah...", ["Maksimal", "Minimal", "Normal", "Standar"], 0),
		],
	},
	{
		subtestName: "Literasi Bahasa Inggris",
		questions: [
			mc(
				"The text is mainly about...",
				["The author's childhood", "The importance of reading", "Different types of books", "How to write a story"],
				1,
			),
			mc(
				"The word 'significant' in paragraph 2 is closest in meaning to...",
				["Unimportant", "Important", "Strange", "Simple"],
				1,
			),
			mc(
				"According to the passage, what should students do to improve their vocabulary?",
				["Watch more television", "Read extensively", "Memorize word lists", "Travel abroad"],
				1,
			),
			mc(
				"The main purpose of the passage is to...",
				[
					"Entertain readers",
					"Persuade students to study harder",
					"Inform readers about a topic",
					"Describe a personal experience",
				],
				2,
			),
			mc(
				"Which of the following statements is NOT true according to the text?",
				[
					"Reading improves language skills",
					"Students should read every day",
					"Reading is only for school assignments",
					"Varied reading materials are beneficial",
				],
				2,
			),
		],
	},
	{
		subtestName: "Penalaran Matematika",
		questions: [
			mc("Jika 2x + 5 = 15, maka nilai x adalah...", ["3", "4", "5", "6"], 2),
			mc(
				"Sebuah persegipanjang memiliki panjang 10 cm dan lebar 5 cm. Luasnya adalah...",
				["30 cm²", "40 cm²", "50 cm²", "60 cm²"],
				2,
			),
			mc("Nilai dari 2³ + 2² adalah...", ["8", "10", "12", "16"], 2),
			mc("Jika 3x = 27, maka x² adalah...", ["36", "49", "64", "81"], 3),
			mc("Median dari data: 2, 4, 4, 5, 7, 9 adalah...", ["4", "4.5", "5", "6"], 1),
			essay("Hitunglah hasil dari 15 + 27. Tuliskan jawabanmu dalam bentuk angka.", "42"),
			essay("Berapakah hasil dari 100 dibagi 4? Tuliskan jawabanmu.", "25"),
		],
	},
];

export async function seedTryout(db: NodePgDatabase) {
	await db.transaction(async (tx) => {
		const tryoutResult = await tx.insert(tryout).values(TRYOUT_DATA).returning({ id: tryout.id });
		const tryoutRow = tryoutResult[0];
		if (!tryoutRow) throw new Error("Failed to create tryout");
		console.log(`Tryout created: ${tryoutRow.id}`);

		const insertedSubtests: { id: number; name: string }[] = [];
		for (const subtestData of SUBTEST_DATA) {
			const subtestResult = await tx
				.insert(tryoutSubtest)
				.values({
					tryoutId: tryoutRow.id,
					name: subtestData.name,
					duration: subtestData.duration,
					questionOrder: "sequential",
					order: subtestData.order,
				})
				.returning({ id: tryoutSubtest.id, name: tryoutSubtest.name });
			const subtestRow = subtestResult[0];
			if (!subtestRow) throw new Error("Failed to create subtest");
			insertedSubtests.push(subtestRow);
			console.log(`  Subtest created: ${subtestRow.name} (${subtestData.duration} min)`);
		}

		for (const questionGroup of QUESTION_DATA) {
			const targetSubtest = insertedSubtests.find((subtest) => subtest.name === questionGroup.subtestName);
			if (!targetSubtest) continue;

			for (const questionData of questionGroup.questions) {
				const questionResult = await tx
					.insert(question)
					.values({
						type: questionData.type,
						discussion: "Dummy Discussion",
						content: questionData.content,
						essayCorrectAnswer: "essayCorrectAnswer" in questionData ? questionData.essayCorrectAnswer : null,
						tags: [],
					})
					.returning({ id: question.id });
				const questionRow = questionResult[0];
				if (!questionRow) throw new Error("Failed to create question");

				await tx.insert(tryoutSubtestQuestion).values({
					subtestId: targetSubtest.id,
					questionId: questionRow.id,
				});

				for (const choiceData of questionData.choices) {
					await tx.insert(questionChoice).values({
						questionId: questionRow.id,
						code: choiceData.code,
						content: choiceData.content,
						isCorrect: choiceData.isCorrect,
					});
				}
			}
			console.log(`Questions created for ${questionGroup.subtestName}: ${questionGroup.questions.length}`);
		}

		console.log("Tryout seed completed");
	});
}

export async function clearTryout(db: NodePgDatabase) {
	const tables = [
		[tryoutUserAnswer, "tryout_user_answer"],
		[tryoutSubtestQuestion, "tryout_subtest_question"],
		[questionChoice, "tryout_question_choice"],
		[question, "tryout_question"],
		[tryoutSubtestAttempt, "tryout_subtest_attempt"],
		[tryoutAttempt, "tryout_attempt"],
		[tryoutSubtest, "tryout_subtest"],
		[tryout, "tryout"],
	] as const;
	for (const [table, name] of tables) {
		try {
			await db.delete(table);
		} catch {
			console.log(`${name} table not found, skipping clear`);
		}
	}
}
