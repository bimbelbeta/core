import { expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { E2E_SERVER_URL, E2E_WEB_URL } from "../../fixtures/accounts";

async function callApi(request: APIRequestContext, procedure: string, input: unknown) {
	const response = await request.post(`${E2E_SERVER_URL}/rpc/${procedure}`, {
		data: { json: input },
		headers: { Origin: E2E_WEB_URL },
	});
	const body = await response.text();
	expect(response.ok(), `${procedure} failed: ${body}`).toBe(true);
	return body;
}

async function createRecord(request: APIRequestContext, procedure: string, input: unknown) {
	const id = Number(/"id":(\d+)/.exec(await callApi(request, procedure, input))?.[1]);
	expect(id, `${procedure} returned no id`).toBeGreaterThan(0);
	return id;
}

/** A draft tryout of its own, so a test can change its questions without touching the seeded tryouts. */
export async function createSubtestWithQuestions(request: APIRequestContext, questionTexts: string[]) {
	const tryoutId = await createRecord(request, "admin/tryout/create", {
		title: `Tryout lepas soal ${Date.now()}`,
		category: "utbk",
	});
	const subtestId = await createRecord(request, "admin/tryout/subtest/create", {
		tryoutId,
		name: "Subtest lepas soal",
		duration: 10,
	});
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
	return { tryoutId, subtestId };
}
