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

const CODES = ["A", "B", "C", "D"] as const;
const makeChoices = (items: string[], correct: number[]) =>
	items.map((content, idx) => ({ code: CODES[idx] ?? String(idx), content, isCorrect: correct.includes(idx) }));

type SeedQuestion =
	| { content: string; discussion: string; type: "multiple_choice"; choices: ReturnType<typeof makeChoices> }
	| { content: string; discussion: string; type: "multiple_choice_complex"; choices: ReturnType<typeof makeChoices> }
	| {
			content: string;
			discussion: string;
			type: "essay";
			essayCorrectAnswer: string;
			choices: ReturnType<typeof makeChoices>;
	  };

const mc = (
	content: string,
	choices: string[],
	correct: number,
	discussion = "Pembahasan pilihan ganda.",
): SeedQuestion => ({
	content,
	discussion,
	type: "multiple_choice",
	choices: makeChoices(choices, [correct]),
});

const mcc = (
	content: string,
	choices: string[],
	correct: number[],
	discussion = "Pembahasan pilihan ganda kompleks.",
): SeedQuestion => ({
	content,
	discussion,
	type: "multiple_choice_complex",
	choices: makeChoices(choices, correct),
});

const essay = (
	content: string,
	essayCorrectAnswer: string,
	discussion = "Pembahasan isian singkat.",
): SeedQuestion => ({
	content,
	discussion,
	type: "essay",
	essayCorrectAnswer,
	choices: makeChoices([], []),
});

type SeedTryoutDef = {
	key: "utbk2" | "tkaSma" | "tkaSmp";
	title: string;
	description: string;
	category: "utbk" | "sma" | "smp";
	subtests: { name: string; duration: number; order: number; questions: SeedQuestion[] }[];
};

const UAT_TRYOUT_DEFS: SeedTryoutDef[] = [
	{
		key: "utbk2",
		title: "Tryout UTBK SNBT Gelombang 2",
		description: "Paket latihan lanjutan UTBK SNBT untuk uji coba alur ujian dan papan peringkat",
		category: "utbk",
		subtests: [
			{
				name: "Penalaran Umum",
				duration: 15,
				order: 1,
				questions: [
					mc("Barisan 2, 6, 12, 20, ... Suku berikutnya adalah...", ["28", "30", "32", "36"], 1),
					mc(
						"Semua peserta ujian wajib membawa kartu peserta. Budi tidak membawa kartu peserta.",
						[
							"Budi bukan peserta ujian",
							"Budi lupa membawa kartu",
							"Budi tetap boleh ikut ujian",
							"Tidak ada kesimpulan",
						],
						0,
					),
					mcc("Pilih bilangan prima di antara pilihan berikut:", ["11", "15", "17", "21"], [0, 2]),
				],
			},
			{
				name: "Penalaran Matematika",
				duration: 15,
				order: 2,
				questions: [
					mc("Jika f(x) = 3x - 2, maka f(4) adalah...", ["8", "10", "12", "14"], 1),
					essay("Berapakah akar kuadrat dari 144?", "12"),
				],
			},
		],
	},
	{
		key: "tkaSma",
		title: "Tryout TKA SMA Saintek 2025",
		description: "Simulasi Tes Kemampuan Akademik jenjang SMA dengan penilaian skala 0-100",
		category: "sma",
		subtests: [
			{
				name: "Matematika Wajib",
				duration: 20,
				order: 1,
				questions: [
					mc("Turunan pertama dari f(x) = x³ - 3x adalah...", ["3x² - 3", "3x² + 3", "x² - 3", "3x - 3"], 0),
					mc("Nilai dari log₁₀(1000) adalah...", ["2", "3", "4", "10"], 1),
					mcc(
						"Pernyataan yang benar tentang fungsi kuadrat y = x² - 4 adalah...",
						["Memotong sumbu X di x = 2", "Memotong sumbu X di x = -2", "Titik puncak di (0, 4)", "Terbuka ke bawah"],
						[0, 1],
					),
					essay("Hitung hasil dari 7 × 8.", "56"),
				],
			},
			{
				name: "Fisika",
				duration: 20,
				order: 2,
				questions: [
					mc(
						"Sebuah benda bermassa 2 kg diberi gaya 10 N. Percepatannya adalah...",
						["2 m/s²", "5 m/s²", "10 m/s²", "20 m/s²"],
						1,
					),
					mc("Satuan SI untuk daya listrik adalah...", ["Joule", "Newton", "Watt", "Volt"], 2),
					mc(
						"Hukum kekekalan energi menyatakan bahwa energi...",
						[
							"Dapat diciptakan dari ketiadaan",
							"Tidak dapat diciptakan maupun dimusnahkan",
							"Selalu berkurang setiap detik",
							"Hanya ada pada benda bergerak",
						],
						1,
					),
				],
			},
		],
	},
	{
		key: "tkaSmp",
		title: "Tryout TKA SMP 2025",
		description: "Simulasi Tes Kemampuan Akademik jenjang SMP untuk Matematika dan IPA Terpadu",
		category: "smp",
		subtests: [
			{
				name: "Matematika SMP",
				duration: 15,
				order: 1,
				questions: [
					mc("Keliling persegi dengan sisi 9 cm adalah...", ["18 cm", "27 cm", "36 cm", "81 cm"], 2),
					essay("Berapakah 12 × 5?", "60"),
				],
			},
			{
				name: "IPA Terpadu",
				duration: 15,
				order: 2,
				questions: [
					mc(
						"Proses pembuatan makanan pada tumbuhan dengan bantuan cahaya matahari disebut...",
						["Respirasi", "Fotosintesis", "Transpirasi", "Fermentasi"],
						1,
					),
					mc("Planet terdekat dengan Matahari adalah...", ["Venus", "Bumi", "Merkurius", "Mars"], 2),
				],
			},
		],
	},
];

type SeededTryoutMeta = {
	id: number;
	category: "utbk" | "sma" | "smp";
	subtests: {
		id: number;
		questions: {
			id: number;
			type: "multiple_choice" | "multiple_choice_complex" | "essay";
			essayCorrectAnswer: string | null;
			correctChoiceIds: number[];
			wrongChoiceId: number | null;
		}[];
	}[];
};

async function seedFinishedAttempt(
	tx: Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0],
	params: {
		tryoutMeta: SeededTryoutMeta;
		userId: string;
		attemptNumber: number;
		correctRatio: number;
		minutesAgo: number;
	},
) {
	const { tryoutMeta, userId, attemptNumber, correctRatio, minutesAgo } = params;
	const completedAt = new Date(Date.now() - minutesAgo * 60 * 1000);
	const startedAt = new Date(completedAt.getTime() - 40 * 60 * 1000);
	const deadline = new Date(startedAt.getTime() + 90 * 60 * 1000);
	const scale = tryoutMeta.category !== "utbk" ? 100 : 1000;

	const subtestScores: number[] = [];
	const subtestPlans = tryoutMeta.subtests.map((subtest) => {
		const total = subtest.questions.length;
		const correctCount = Math.min(total, Math.max(0, Math.round(total * correctRatio)));
		const score = total > 0 ? Math.round((correctCount / total) * scale * 100) / 100 : 0;
		if (total > 0) subtestScores.push(score);
		return { subtest, correctCount, score };
	});

	const totalScore =
		subtestScores.length > 0
			? Math.round((subtestScores.reduce((sum, score) => sum + score, 0) / subtestScores.length) * 100) / 100
			: 0;

	const [attemptRow] = await tx
		.insert(tryoutAttempt)
		.values({
			userId,
			tryoutId: tryoutMeta.id,
			attemptNumber,
			startedAt,
			deadline,
			completedAt,
			status: "finished",
			score: totalScore,
		})
		.returning({ id: tryoutAttempt.id });
	if (!attemptRow) throw new Error("Failed to seed tryout attempt");

	for (const plan of subtestPlans) {
		await tx.insert(tryoutSubtestAttempt).values({
			tryoutAttemptId: attemptRow.id,
			subtestId: plan.subtest.id,
			startedAt,
			deadline,
			completedAt,
			status: "finished",
			score: plan.score,
		});

		for (let i = 0; i < plan.subtest.questions.length; i++) {
			const question = plan.subtest.questions[i];
			if (!question) continue;
			const ok = i < plan.correctCount;
			await tx.insert(tryoutUserAnswer).values(
				question.type === "essay"
					? {
							attemptId: attemptRow.id,
							questionId: question.id,
							essayAnswer: ok ? (question.essayCorrectAnswer ?? "0") : "999",
						}
					: question.type === "multiple_choice_complex"
						? {
								attemptId: attemptRow.id,
								questionId: question.id,
								selectedChoiceIds: ok
									? question.correctChoiceIds
									: question.wrongChoiceId !== null
										? [question.wrongChoiceId]
										: [],
							}
						: {
								attemptId: attemptRow.id,
								questionId: question.id,
								selectedChoiceId: ok ? (question.correctChoiceIds[0] ?? null) : question.wrongChoiceId,
							},
			);
		}
	}
}

export async function seedTryoutUat(db: NodePgDatabase) {
	const now = Date.now();
	const startsAt = new Date(now - 7 * 24 * 60 * 60 * 1000);
	const endsAt = new Date(now + 30 * 24 * 60 * 60 * 1000);

	await db.transaction(async (tx) => {
		const seededByKey = new Map<SeedTryoutDef["key"], SeededTryoutMeta>();

		for (const def of UAT_TRYOUT_DEFS) {
			const [tryoutRow] = await tx
				.insert(tryout)
				.values({
					title: def.title,
					description: def.description,
					category: def.category,
					status: "published",
					startsAt,
					endsAt,
				})
				.returning({ id: tryout.id });
			if (!tryoutRow) throw new Error(`Failed to create tryout ${def.title}`);

			const subtestsMeta: SeededTryoutMeta["subtests"] = [];
			for (const subtestDef of def.subtests) {
				const [subtestRow] = await tx
					.insert(tryoutSubtest)
					.values({
						tryoutId: tryoutRow.id,
						name: subtestDef.name,
						duration: subtestDef.duration,
						questionOrder: "sequential",
						order: subtestDef.order,
					})
					.returning({ id: tryoutSubtest.id });
				if (!subtestRow) throw new Error(`Failed to create subtest ${subtestDef.name}`);

				const questionsMeta: SeededTryoutMeta["subtests"][number]["questions"] = [];
				for (let qIdx = 0; qIdx < subtestDef.questions.length; qIdx++) {
					const qData = subtestDef.questions[qIdx];
					if (!qData) continue;
					const [qRow] = await tx
						.insert(question)
						.values({
							type: qData.type,
							discussion: qData.discussion,
							content: qData.content,
							essayCorrectAnswer: qData.type === "essay" ? qData.essayCorrectAnswer : null,
							tags: [def.category],
						})
						.returning({ id: question.id });
					if (!qRow) throw new Error("Failed to create question");

					await tx.insert(tryoutSubtestQuestion).values({
						subtestId: subtestRow.id,
						questionId: qRow.id,
						order: qIdx + 1,
					});

					const correctChoiceIds: number[] = [];
					let wrongChoiceId: number | null = null;
					for (const cData of qData.choices) {
						const [cRow] = await tx
							.insert(questionChoice)
							.values({
								questionId: qRow.id,
								code: cData.code,
								content: cData.content,
								isCorrect: cData.isCorrect,
							})
							.returning({ id: questionChoice.id });
						if (!cRow) continue;
						if (cData.isCorrect) correctChoiceIds.push(cRow.id);
						else if (wrongChoiceId === null) wrongChoiceId = cRow.id;
					}

					questionsMeta.push({
						id: qRow.id,
						type: qData.type,
						essayCorrectAnswer: qData.type === "essay" ? qData.essayCorrectAnswer : null,
						correctChoiceIds,
						wrongChoiceId,
					});
				}
				subtestsMeta.push({ id: subtestRow.id, questions: questionsMeta });
			}
			seededByKey.set(def.key, { id: tryoutRow.id, category: def.category, subtests: subtestsMeta });
		}

		const utbk2 = seededByKey.get("utbk2");
		const tkaSma = seededByKey.get("tkaSma");

		if (utbk2) {
			await seedFinishedAttempt(tx, {
				tryoutMeta: utbk2,
				userId: "uat-student-rival-1",
				attemptNumber: 1,
				correctRatio: 0.8,
				minutesAgo: 90,
			});
		}
		if (tkaSma) {
			await seedFinishedAttempt(tx, {
				tryoutMeta: tkaSma,
				userId: "uat-student-rival-1",
				attemptNumber: 1,
				correctRatio: 1.0,
				minutesAgo: 200,
			});
			await seedFinishedAttempt(tx, {
				tryoutMeta: tkaSma,
				userId: "uat-student-main",
				attemptNumber: 1,
				correctRatio: 0.75,
				minutesAgo: 140,
			});
			await seedFinishedAttempt(tx, {
				tryoutMeta: tkaSma,
				userId: "uat-student-main",
				attemptNumber: 2,
				correctRatio: 0.9,
				minutesAgo: 60,
			});
			await seedFinishedAttempt(tx, {
				tryoutMeta: tkaSma,
				userId: "uat-student-rival-2",
				attemptNumber: 1,
				correctRatio: 0.5,
				minutesAgo: 100,
			});
		}

		console.log("Tryout UAT packages & attempts seeded");
	});
}
