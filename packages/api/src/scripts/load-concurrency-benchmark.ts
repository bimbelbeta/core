import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import { tryout, tryoutSubtest, tryoutSubtestQuestion } from "@bimbelbeta/db/schema/tryout";
import { call } from "@orpc/server";
import { inArray, sql } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

export interface LatencySummary {
	count: number;
	minMs: number;
	maxMs: number;
	meanMs: number;
	p50Ms: number;
	p95Ms: number;
	p99Ms: number;
}

type ProcedureName = "start" | "find" | "saveAnswer" | "submitSubtest" | "startSubtest" | "result";

interface PoolActivitySample {
	active: number;
	waiting: number;
	total: number;
}

function roundMs(value: number) {
	return Math.round(value * 100) / 100;
}

export function computePercentile(values: readonly number[], percentile: number): number {
	if (values.length === 0) return 0;
	const clamped = Math.min(100, Math.max(0, percentile));
	const sorted = [...values].sort((left, right) => left - right);
	if (clamped === 0) return roundMs(sorted[0]!);
	const rank = Math.ceil((clamped / 100) * sorted.length) - 1;
	const index = Math.min(sorted.length - 1, Math.max(0, rank));
	return roundMs(sorted[index]!);
}

export function summarizeLatencies(samplesMs: readonly number[]): LatencySummary {
	if (samplesMs.length === 0) {
		return { count: 0, minMs: 0, maxMs: 0, meanMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0 };
	}
	const sorted = [...samplesMs].sort((left, right) => left - right);
	const sum = sorted.reduce((acc, value) => acc + value, 0);
	return {
		count: sorted.length,
		minMs: roundMs(sorted[0]!),
		maxMs: roundMs(sorted[sorted.length - 1]!),
		meanMs: roundMs(sum / sorted.length),
		p50Ms: computePercentile(sorted, 50),
		p95Ms: computePercentile(sorted, 95),
		p99Ms: computePercentile(sorted, 99),
	};
}

function parsePositiveInt(raw: string | undefined, fallback: number) {
	if (!raw) return fallback;
	const parsed = Number.parseInt(raw, 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function readPoolActivity(): Promise<PoolActivitySample> {
	const result = await db.execute<{ active: number; waiting: number; total: number }>(sql`
		SELECT
			count(*) FILTER (WHERE state = 'active')::int AS active,
			count(*) FILTER (WHERE wait_event_type IS NOT NULL AND state = 'active')::int AS waiting,
			count(*)::int AS total
		FROM pg_stat_activity
		WHERE datname = current_database()
	`);
	const row = result.rows[0];
	return {
		active: Number(row?.active ?? 0),
		waiting: Number(row?.waiting ?? 0),
		total: Number(row?.total ?? 0),
	};
}

async function runBenchmark() {
	if (!process.env.DATABASE_URL) {
		throw new Error("DATABASE_URL must be set to run load-concurrency-benchmark");
	}

	const userCount = parsePositiveInt(process.env.BENCH_USERS, 25);
	const questionsPerSubtest = parsePositiveInt(process.env.BENCH_QUESTIONS, 5);
	const runId = `tryout-bench-${crypto.randomUUID()}`;
	const createdTryoutIds: number[] = [];
	const createdQuestionIds: number[] = [];
	const createdUserIds: string[] = [];

	const latencies: Record<ProcedureName, number[]> = {
		start: [],
		find: [],
		saveAnswer: [],
		submitSubtest: [],
		startSubtest: [],
		result: [],
	};

	async function measure<T>(procedure: ProcedureName, fn: () => Promise<T>): Promise<T> {
		const startedAt = performance.now();
		try {
			return await fn();
		} finally {
			latencies[procedure].push(performance.now() - startedAt);
		}
	}

	const poolSamples: PoolActivitySample[] = [];
	let sampler: ReturnType<typeof setInterval> | null = null;

	try {
		const actors = Array.from({ length: userCount }, (_, index) => {
			const id = `${runId}-u-${index}`;
			const session = makeSession({ id, tryoutCredits: 0 });
			return { id, session, options: { context: { session } } };
		});

		await db.insert(user).values(
			actors.map((actor) => ({
				id: actor.id,
				name: actor.id,
				email: actor.session.user.email,
				role: "user" as const,
				tryoutCredits: 0,
			})),
		);
		createdUserIds.push(...actors.map((actor) => actor.id));

		const insertedQuestions = await db
			.insert(question)
			.values(
				Array.from({ length: questionsPerSubtest * 2 }, (_, index) => ({
					type: "multiple_choice" as const,
					content: `${runId}-q-${index}`,
					discussion: "Pembahasan",
				})),
			)
			.returning();
		createdQuestionIds.push(...insertedQuestions.map((question) => question.id));

		const insertedChoices = await db
			.insert(questionChoice)
			.values(
				insertedQuestions.flatMap((question) => [
					{ questionId: question.id, content: "Benar", code: "A", isCorrect: true },
					{ questionId: question.id, content: "Salah", code: "B", isCorrect: false },
				]),
			)
			.returning();

		const questionFixtures = insertedQuestions.map((question) => {
			const choices = insertedChoices.filter((choice) => choice.questionId === question.id);
			return {
				questionId: question.id,
				correctChoiceId: choices.find((choice) => choice.isCorrect)!.id,
			};
		});
		const s1Questions = questionFixtures.slice(0, questionsPerSubtest);
		const s2Questions = questionFixtures.slice(questionsPerSubtest);

		const [createdTryout] = await db
			.insert(tryout)
			.values({ title: runId, status: "published", category: "utbk" })
			.returning();
		createdTryoutIds.push(createdTryout!.id);

		const [s1, s2] = await db
			.insert(tryoutSubtest)
			.values([
				{ tryoutId: createdTryout!.id, name: "Subtest 1", duration: 30, order: 1 },
				{ tryoutId: createdTryout!.id, name: "Subtest 2", duration: 30, order: 2 },
			])
			.returning();

		await db
			.insert(tryoutSubtestQuestion)
			.values([
				...s1Questions.map((question, index) => ({
					subtestId: s1!.id,
					questionId: question.questionId,
					order: index + 1,
				})),
				...s2Questions.map((question, index) => ({
					subtestId: s2!.id,
					questionId: question.questionId,
					order: index + 1,
				})),
			]);

		poolSamples.push(await readPoolActivity());
		sampler = setInterval(() => {
			void readPoolActivity()
				.then((sample) => {
					poolSamples.push(sample);
				})
				.catch(() => {});
		}, 25);

		const wallStart = performance.now();

		const completeSubtest = async (
			actorOptions: { context: { session: ReturnType<typeof makeSession> } },
			subtestId: number,
			questions: ReadonlyArray<{ questionId: number; correctChoiceId: number }>,
		) => {
			await measure("find", () => call(appRouter.tryout.find, { id: createdTryout!.id }, actorOptions));
			for (const question of questions) {
				await measure("saveAnswer", () =>
					call(
						appRouter.tryout.saveAnswer,
						{
							tryoutId: createdTryout!.id,
							questionId: question.questionId,
							answerType: "choice",
							selectedChoiceId: question.correctChoiceId,
						},
						actorOptions,
					),
				);
			}
			await measure("submitSubtest", () =>
				call(appRouter.tryout.submitSubtest, { tryoutId: createdTryout!.id, subtestId }, actorOptions),
			);
		};

		await Promise.all(
			actors.map(async (actor) => {
				const started = await measure("start", () =>
					call(appRouter.tryout.start, { id: createdTryout!.id }, actor.options),
				);
				await completeSubtest(actor.options, s1!.id, s1Questions);
				await measure("startSubtest", () =>
					call(appRouter.tryout.startSubtest, { tryoutId: createdTryout!.id, subtestId: s2!.id }, actor.options),
				);
				await completeSubtest(actor.options, s2!.id, s2Questions);
				await measure("result", () => call(appRouter.tryout.result, { attemptId: started.id }, actor.options));
			}),
		);

		const elapsedMs = roundMs(performance.now() - wallStart);
		if (sampler) {
			clearInterval(sampler);
			sampler = null;
		}
		poolSamples.push(await readPoolActivity());

		const procedures = {
			start: summarizeLatencies(latencies.start),
			find: summarizeLatencies(latencies.find),
			saveAnswer: summarizeLatencies(latencies.saveAnswer),
			submitSubtest: summarizeLatencies(latencies.submitSubtest),
			startSubtest: summarizeLatencies(latencies.startSubtest),
			result: summarizeLatencies(latencies.result),
		};

		const totalOperations = Object.values(procedures).reduce((sum, entry) => sum + entry.count, 0);
		const elapsedSeconds = elapsedMs / 1000;

		const report = {
			config: { users: userCount, questionsPerSubtest, subtests: 2 },
			elapsedMs,
			totalOperations,
			throughput: {
				operationsPerSecond: elapsedSeconds > 0 ? roundMs(totalOperations / elapsedSeconds) : 0,
				examsPerSecond: elapsedSeconds > 0 ? roundMs(userCount / elapsedSeconds) : 0,
			},
			pgStatActivity: {
				samples: poolSamples.length,
				peakActive: Math.max(...poolSamples.map((sample) => sample.active)),
				peakWaiting: Math.max(...poolSamples.map((sample) => sample.waiting)),
				peakTotal: Math.max(...poolSamples.map((sample) => sample.total)),
			},
			procedures,
		};

		console.log(JSON.stringify(report, null, 2));
	} finally {
		if (sampler) clearInterval(sampler);
		if (createdTryoutIds.length > 0) {
			await db.delete(tryout).where(inArray(tryout.id, createdTryoutIds));
		}
		if (createdQuestionIds.length > 0) {
			await db.delete(question).where(inArray(question.id, createdQuestionIds));
		}
		if (createdUserIds.length > 0) {
			await db.delete(user).where(inArray(user.id, createdUserIds));
		}
		await db.$client.end();
	}
}

if (import.meta.main) {
	await runBenchmark();
}
