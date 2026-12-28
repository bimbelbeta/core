import type { APIRequestContext } from "@playwright/test";
import { callApi, createRecord } from "../../fixtures/api";

type SubtestInput = { name: string; duration: number; questionTexts: string[] };

/** Every question is an essay whose correct answer is "1". */
async function createSubtest(
	request: APIRequestContext,
	tryoutId: number,
	{ name, duration, questionTexts }: SubtestInput,
) {
	const subtestId = await createRecord(request, "admin/tryout/subtest/create", { tryoutId, name, duration });
	const questionIds: number[] = [];
	for (const text of questionTexts) {
		const questionId = await createRecord(request, "admin/tryout/questions/create", {
			type: "essay",
			content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] },
			discussion: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan" }] }] },
			essayCorrectAnswer: "1",
		});
		questionIds.push(questionId);
	}
	await callApi(request, "admin/tryout/questionsBulk/bulkAddQuestionsToSubtest", { subtestId, questionIds });
	return subtestId;
}

/** A draft tryout of its own, so a test can change its questions without touching the seeded tryouts. */
export async function createSubtestWithQuestions(request: APIRequestContext, questionTexts: string[]) {
	const tryoutId = await createRecord(request, "admin/tryout/create", {
		title: `Tryout lepas soal ${Date.now()}`,
		category: "utbk",
	});
	const subtestId = await createSubtest(request, tryoutId, {
		name: "Subtest lepas soal",
		duration: 10,
		questionTexts,
	});
	return { tryoutId, subtestId };
}

export async function createPublishedTryout(request: APIRequestContext, title: string, subtests: SubtestInput[]) {
	const tryoutId = await createRecord(request, "admin/tryout/create", {
		title: `${title} ${Date.now()}`,
		category: "utbk",
	});
	for (const subtest of subtests) await createSubtest(request, tryoutId, subtest);
	await callApi(request, "admin/tryout/update", { id: tryoutId, status: "published" });
	return tryoutId;
}
