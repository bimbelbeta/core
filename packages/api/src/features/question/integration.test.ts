import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import { call } from "@orpc/server";
import { eq, inArray } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";

describe("admin router", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `question-integration-${crypto.randomUUID()}`;
	const session = makeSession({ id, role: "admin" });
	const options = { context: { session } };
	const createdQuestionIds: number[] = [];
	const MISSING_ID = 2_147_483_647;

	async function entryChoiceIds(questionId: number) {
		const rows = await db.select().from(questionChoice).where(eq(questionChoice.questionId, questionId));
		return rows.map((row) => ({ id: row.id, code: row.code }));
	}

	async function createQuestion(type: "multiple_choice" | "multiple_choice_complex" | "essay", choiceCount = 0) {
		const created = await call(
			appRouter.admin.tryout.questions.create,
			{
				type,
				content: `${id} ${type}`,
				discussion: "Pembahasan",
				choices:
					type === "essay"
						? undefined
						: Array.from({ length: choiceCount }, (_, index) => ({
								content: `Pilihan ${index + 1}`,
								isCorrect: index === 0,
							})),
			},
			options,
		);
		createdQuestionIds.push(created.id);
		return created;
	}

	describe.skipIf(!enabled)("admin question feature", () => {
		afterAll(async () => {
			if (createdQuestionIds.length > 0) {
				await db.delete(question).where(inArray(question.id, createdQuestionIds));
			}
		});

		test("creates a question and manages its choices through every admin handler", async () => {
			const created = await createQuestion("multiple_choice", 2);
			expect(created.message).toBe("Soal berhasil dibuat");

			const initialChoices = await entryChoiceIds(created.id);
			expect(initialChoices.map((choice) => choice.code).sort()).toEqual(["A", "B"]);

			const listed = await call(appRouter.admin.tryout.questions.list, { search: id }, options);
			const listedQuestion = listed.items.find((item) => item.id === created.id);
			expect(listedQuestion?.content).toEqual({
				type: "doc",
				content: [{ type: "paragraph", content: [{ type: "text", text: `${id} multiple_choice` }] }],
			});
			expect(listedQuestion?.type).toBe("multiple_choice");
			expect(listedQuestion).not.toHaveProperty("discussion");
			expect(listedQuestion).not.toHaveProperty("discussionJson");
			expect(listedQuestion).not.toHaveProperty("contentJson");
			expect(listedQuestion).not.toHaveProperty("essayCorrectAnswer");

			await call(
				appRouter.admin.tryout.questions.update,
				{
					id: created.id,
					content: `${id} diperbarui`,
					discussion: "Pembahasan baru",
					choices: [
						{ id: initialChoices[0]!.id, content: "Diperbarui", isCorrect: false },
						{ content: "Brokol", isCorrect: true },
					],
				},
				options,
			);
			const [updatedRow] = await db.select().from(question).where(eq(question.id, created.id));
			expect(updatedRow!.content).toBe(`${id} diperbarui`);
			expect(
				(await db.select().from(questionChoice).where(eq(questionChoice.questionId, created.id))).map((row) => [
					row.code,
					row.content,
					row.isCorrect,
				]),
			).toEqual([
				["A", "Diperbarui", false],
				["B", "Brokol", true],
			]);

			const newChoice = await call(
				appRouter.admin.tryout.questions.createChoice,
				{ questionId: created.id, content: "Wortel", isCorrect: true },
				options,
			);
			expect(newChoice.message).toBe("Pilihan jawaban berhasil dibuat");
			const [codedRow] = await db.select().from(questionChoice).where(eq(questionChoice.id, newChoice.id));
			expect(codedRow!.code).toBe("C");

			await call(
				appRouter.admin.tryout.questions.updateChoice,
				{ id: newChoice.id, content: "Wortel besar", isCorrect: false },
				options,
			);
			const [updatedChoiceRow] = await db.select().from(questionChoice).where(eq(questionChoice.id, newChoice.id));
			expect(updatedChoiceRow!.content).toBe("Wortel besar");
			expect(updatedChoiceRow!.isCorrect).toBe(false);

			const found = await call(appRouter.admin.tryout.questions.find, { id: created.id }, options);
			expect(found.question).toMatchObject({
				id: created.id,
				type: "multiple_choice",
				essayCorrectAnswer: null,
			});
			expect(found.question.content).toEqual({
				type: "doc",
				content: [{ type: "paragraph", content: [{ type: "text", text: `${id} diperbarui` }] }],
			});
			expect(found.choices.map((choice) => choice.code)).toEqual(["A", "B", "C"]);

			await call(appRouter.admin.tryout.questions.removeChoice, { id: newChoice.id }, options);
			expect(await db.select().from(questionChoice).where(eq(questionChoice.id, newChoice.id))).toHaveLength(0);

			await call(appRouter.admin.tryout.questions.remove, { id: created.id }, options);
			expect(await db.select().from(question).where(eq(question.id, created.id))).toHaveLength(0);
		});

		test("searches questions with whitespace, punctuation, and category filters", async () => {
			const marker = `qsearch-${crypto.randomUUID()}`;
			const [mathRow] = await db
				.insert(question)
				.values({
					type: "essay",
					content: `${marker} alpha`,
					contentJson: {
						type: "doc",
						content: [
							{ type: "paragraph", content: [{ type: "text", text: `${marker} alpha` }] },
							{ type: "paragraph", content: [{ type: "inlineMath", attrs: { latex: "\\frac{x}{2}" } }] },
						],
					},
					discussion: "secret discussion",
					discussionJson: {
						type: "doc",
						content: [{ type: "paragraph", content: [{ type: "text", text: "secret" }] }],
					},
					essayCorrectAnswer: "secret answer",
					tags: ["utbk", "matematika"],
				})
				.returning({ id: question.id });
			const [legacyRow] = await db
				.insert(question)
				.values({
					type: "essay",
					content: `${marker} ???`,
					contentJson: null,
					discussion: "",
					discussionJson: null,
					tags: ["literasi"],
				})
				.returning({ id: question.id });
			if (!mathRow || !legacyRow) throw new Error("Gagal membuat data pengujian pencarian soal");
			createdQuestionIds.push(mathRow.id, legacyRow.id);

			const byLatex = await call(appRouter.admin.tryout.questions.list, { search: `${marker} frac` }, options);
			expect(byLatex.items.map((item) => item.id)).toEqual([mathRow.id]);

			const byCategory = await call(
				appRouter.admin.tryout.questions.list,
				{ search: marker, category: "utbk" },
				options,
			);
			expect(byCategory.items.map((item) => item.id)).toEqual([mathRow.id]);

			const byPunctuation = await call(appRouter.admin.tryout.questions.list, { search: "???" }, options);
			expect(byPunctuation.items.some((item) => item.id === legacyRow.id)).toBe(true);

			const byWhitespace = await call(appRouter.admin.tryout.questions.list, { search: "   ", limit: 10 }, options);
			expect(byWhitespace.items.length).toBeGreaterThanOrEqual(2);
		});

		test("still returns NOT_FOUND for a bad question or choice id", async () => {
			await expect(call(appRouter.admin.tryout.questions.find, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Soal tidak ditemukan",
			});
			await expect(
				call(
					appRouter.admin.tryout.questions.update,
					{ id: MISSING_ID, content: "Soal", discussion: "Pembahasan" },
					options,
				),
			).rejects.toMatchObject({ code: "NOT_FOUND", message: "Soal tidak ditemukan" });
			await expect(call(appRouter.admin.tryout.questions.remove, { id: MISSING_ID }, options)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Soal tidak ditemukan",
			});
			await expect(
				call(appRouter.admin.tryout.questions.updateChoice, { id: MISSING_ID, content: "Pilihan" }, options),
			).rejects.toMatchObject({ code: "NOT_FOUND", message: "Pilihan jawaban tidak ditemukan" });
			await expect(
				call(appRouter.admin.tryout.questions.removeChoice, { id: MISSING_ID }, options),
			).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Pilihan jawaban tidak ditemukan",
			});
		});

		test("translates the validation rules to BAD_REQUEST", async () => {
			await expect(
				call(
					appRouter.admin.tryout.questions.create,
					{
						type: "multiple_choice",
						content: "Soal",
						discussion: "Pembahasan",
						choices: [{ content: "Satu-satunya", isCorrect: true }],
					},
					options,
				),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Soal pilihan ganda harus memiliki minimal 2 pilihan",
			});
			expect(await db.select().from(question).where(eq(question.content, "Soal"))).toHaveLength(0);

			const created = await createQuestion("multiple_choice_complex", 2);
			for (let index = 0; index < 5; index += 1) {
				const added = await call(
					appRouter.admin.tryout.questions.createChoice,
					{ questionId: created.id, content: `Pilihan tambahan ${index}`, isCorrect: false },
					options,
				);
				expect(await entryChoiceIds(created.id)).toHaveLength(3 + index);
				expect(added.message).toBe("Pilihan jawaban berhasil dibuat");
			}

			await expect(
				call(
					appRouter.admin.tryout.questions.createChoice,
					{ questionId: created.id, content: "Kelebihan", isCorrect: false },
					options,
				),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Maksimal pilihan tercapai (7 pilihan)",
			});
			expect(await entryChoiceIds(created.id)).toHaveLength(7);
		});
	});
});

describe("question images", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const marker = `gallery-${crypto.randomUUID()}`;
	const now = new Date();
	const session = makeSession({ id: marker, role: "admin", tryoutCredits: 0 });
	const options = { context: { session } };
	const endpoint = appRouter.admin.tryout.questions.listImages;
	const ids: number[] = [];
	const url = (name: string) => `https://example.com/${marker}/${name}.png`;
	const firstUrl = url("a");
	const secondUrl = url("b");
	const thirdUrl = url("c");
	const image = (src: unknown) => ({ type: "image", attrs: { src } });
	const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
	const doc = (...content: unknown[]) => ({ type: "doc", content });
	let newestId: number;

	async function seed(
		contentJson: unknown,
		discussionJson: unknown,
		content = "legacy text",
		createdAt: Date | null = null,
	) {
		const [row] = await db
			.insert(question)
			.values({
				type: "essay",
				content,
				discussion: "",
				contentJson,
				discussionJson,
				createdAt,
			})
			.returning({ id: question.id });
		if (!row) throw new Error("Gagal membuat data pengujian galeri");
		ids.push(row.id);
		return row.id;
	}

	const list = (input: { limit?: number; after?: string; before?: string; search?: string } = {}) =>
		call(endpoint, { search: marker, ...input }, options);

	describe.skipIf(!enabled)("question image gallery", () => {
		beforeAll(async () => {
			await seed(
				doc(paragraph("Old question"), image(firstUrl), image(firstUrl), image(secondUrl)),
				null,
				"legacy text",
				now,
			);
			newestId = await seed(
				doc(paragraph(`Unique preview ${marker}`), {
					type: "blockquote",
					content: [image(firstUrl)],
				}),
				doc(image(firstUrl), image(thirdUrl), image(""), image(42), { type: "image", attrs: {} }),
			);
			await seed(null, null, `https://example.com/${marker}/not-an-image.png`);
			await seed(doc(paragraph("No image"), { type: "link", attrs: { src: url("not-image") } }), null);
		});

		afterAll(async () => {
			if (ids.length) await db.delete(question).where(inArray(question.id, ids));
		});

		test("returns distinct image URLs from nested content and discussion", async () => {
			const result = await list();
			expect(result.items.map((item) => item.url)).toEqual([thirdUrl, secondUrl, firstUrl]);
			expect(result.items.find((item) => item.url === firstUrl)).toEqual({
				url: firstUrl,
				questionId: newestId,
				questionPreview: `Unique preview ${marker}`,
				createdAt: null,
			});
			expect(result.items.find((item) => item.url === secondUrl)?.createdAt).toEqual(now);
			expect(result.pageInfo.hasNextPage).toBe(false);
			expect(result.pageInfo.hasPreviousPage).toBe(false);
		});

		test("searches URLs and question preview without interpreting wildcards", async () => {
			expect((await list({ search: `${marker.toUpperCase()}/B.PNG` })).items.map((item) => item.url)).toEqual([
				secondUrl,
			]);
			expect((await list({ search: `Unique preview ${marker}` })).items.map((item) => item.url)).toEqual([
				thirdUrl,
				firstUrl,
			]);
			expect((await list({ search: `${marker}/_.png` })).items).toEqual([]);
		});

		test("uses forward and backward URL cursors without missing same-question images", async () => {
			const first = await list({ limit: 1 });
			expect(first.items.map((item) => item.url)).toEqual([thirdUrl]);
			expect(first.pageInfo.hasNextPage).toBe(true);
			expect(first.pageInfo.hasPreviousPage).toBe(false);
			const next = await list({ limit: 1, after: first.pageInfo.endCursor! });
			expect(next.items.map((item) => item.url)).toEqual([secondUrl]);
			expect(next.pageInfo.hasNextPage).toBe(true);
			expect(next.pageInfo.hasPreviousPage).toBe(true);
			const last = await list({ limit: 1, after: next.pageInfo.endCursor! });
			expect(last.items.map((item) => item.url)).toEqual([firstUrl]);
			expect(last.pageInfo.hasNextPage).toBe(false);
			const previous = await list({ limit: 1, before: last.pageInfo.startCursor! });
			expect(previous).toEqual(next);
			expect(await list({ limit: 1, before: previous.pageInfo.startCursor! })).toEqual(first);
		});

		test("does not match stale owner preview, handles split text nodes and JSON escapes", async () => {
			const sharedUrl = url("shared");
			const spanUrl = url("span");
			const escapedUrl = url("escaped");
			await seed(doc(paragraph(`stale-owner-${marker}`), image(sharedUrl)), null);
			const newestSharedId = await seed(doc(paragraph(`fresh-owner-${marker}`), image(sharedUrl)), null);
			await seed(
				doc(
					{
						type: "paragraph",
						content: [
							{ type: "text", text: "Alpha" },
							{ type: "text", text: marker },
						],
					},
					image(spanUrl),
				),
				null,
			);
			await seed(doc(paragraph(`say "hi" \\ ${marker}`), image(escapedUrl)), null);

			expect(await list({ search: `stale-owner-${marker}` })).toEqual({
				items: [],
				pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null },
			});
			const fresh = await list({ search: `fresh-owner-${marker}` });
			expect(fresh.items).toHaveLength(1);
			expect(fresh.items[0]?.url).toBe(sharedUrl);
			expect(fresh.items[0]?.questionId).toBe(newestSharedId);

			const split = await list({ search: `Alpha ${marker}` });
			expect(split.items.map((item) => item.url)).toEqual([spanUrl]);

			const escaped = await list({ search: `"hi" \\ ${marker}` });
			expect(escaped.items.map((item) => item.url)).toEqual([escapedUrl]);
		});

		test("returns an empty page when no URL matches", async () => {
			expect(await list({ search: `${marker}/missing` })).toEqual({
				items: [],
				pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null },
			});
		});

		test("rejects invalid pagination input", async () => {
			for (const input of [{ limit: 0 }, { limit: -1 }, { limit: 1.5 }, { after: "!" }, { before: "" }]) {
				await expect(list(input)).rejects.toMatchObject({ code: "BAD_REQUEST" });
			}
			const first = await list({ limit: 1 });
			await expect(
				list({ after: first.pageInfo.endCursor!, before: first.pageInfo.startCursor! }),
			).rejects.toMatchObject({ code: "BAD_REQUEST" });
		});
	});
});

describe("question type switch", () => {
	const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
	const id = `question-type-switch-${crypto.randomUUID()}`;
	const session = makeSession({ id, role: "admin" });
	const options = { context: { session } };
	const createdQuestionIds: number[] = [];

	async function createQuestion(type: "multiple_choice" | "essay") {
		const created = await call(
			appRouter.admin.tryout.questions.create,
			{
				type,
				content: `${id} ${type}`,
				discussion: "Pembahasan",
				...(type === "multiple_choice"
					? {
							choices: [
								{ content: "Benar", isCorrect: true },
								{ content: "Salah", isCorrect: false },
							],
						}
					: null),
			},
			options,
		);

		createdQuestionIds.push(created.id);
		return created.id;
	}

	describe.skipIf(!enabled)("question type switch", () => {
		afterAll(async () => {
			if (createdQuestionIds.length > 0) {
				await db.delete(question).where(inArray(question.id, createdQuestionIds));
			}
		});

		test("switches between choice and essay without retaining incompatible data", async () => {
			const questionId = await createQuestion("multiple_choice");

			await call(
				appRouter.admin.tryout.questions.update,
				{
					id: questionId,
					type: "essay",
					content: `${id} essay`,
					discussion: "Pembahasan essay",
					essayCorrectAnswer: "Jawaban acuan",
				},
				options,
			);

			const [essay] = await db.select().from(question).where(eq(question.id, questionId));
			expect(essay).toMatchObject({ type: "essay", essayCorrectAnswer: "Jawaban acuan" });
			expect(await db.select().from(questionChoice).where(eq(questionChoice.questionId, questionId))).toEqual([]);

			await call(
				appRouter.admin.tryout.questions.update,
				{
					id: questionId,
					type: "multiple_choice",
					content: `${id} pilihan`,
					discussion: "Pembahasan pilihan",
					choices: [
						{ content: "Pilihan benar", isCorrect: true },
						{ content: "Pilihan salah", isCorrect: false },
					],
				},
				options,
			);

			const [multipleChoice] = await db.select().from(question).where(eq(question.id, questionId));
			expect(multipleChoice).toMatchObject({ type: "multiple_choice", essayCorrectAnswer: null });
			expect(
				(await db.select().from(questionChoice).where(eq(questionChoice.questionId, questionId))).map((choice) => [
					choice.code,
					choice.content,
					choice.isCorrect,
				]),
			).toEqual([
				["A", "Pilihan benar", true],
				["B", "Pilihan salah", false],
			]);
		});

		test("rejects an invalid type switch before changing the stored question", async () => {
			const questionId = await createQuestion("essay");

			await call(
				appRouter.admin.tryout.questions.update,
				{
					id: questionId,
					content: `${id} essay`,
					discussion: "Pembahasan essay",
					essayCorrectAnswer: "Jawaban acuan",
				},
				options,
			);

			await expect(
				call(
					appRouter.admin.tryout.questions.update,
					{
						id: questionId,
						type: "multiple_choice",
						content: `${id} pilihan tidak valid`,
						discussion: "Pembahasan pilihan",
						choices: [{ content: "Satu-satunya", isCorrect: true }],
					},
					options,
				),
			).rejects.toMatchObject({
				code: "BAD_REQUEST",
				message: "Soal pilihan ganda harus memiliki minimal 2 pilihan",
			});

			const [essay] = await db.select().from(question).where(eq(question.id, questionId));
			expect(essay).toMatchObject({ type: "essay", essayCorrectAnswer: "Jawaban acuan" });
			expect(await db.select().from(questionChoice).where(eq(questionChoice.questionId, questionId))).toEqual([]);
		});
	});
});
