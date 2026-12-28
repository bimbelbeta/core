import type { APIRequestContext } from "@playwright/test";
import { createRecord } from "../../fixtures/api";

function createDocument(text: string) {
	return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

/** A subject of its own with 1 lesson that has a video and a note. */
export async function createSubjectWithLesson(request: APIRequestContext) {
	const uniqueId = crypto.randomUUID();
	const name = `Kelas baru ${uniqueId}`;
	const subjectId = await createRecord(request, "admin/subject/create", {
		name,
		shortName: `BARU-${uniqueId}`,
		category: "utbk",
	});
	await createRecord(request, "admin/content/create", {
		subjectId,
		title: "Materi pertama",
		video: { videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", content: createDocument("Isi video pertama") },
		note: { content: createDocument("Isi catatan pertama") },
	});
	return name;
}
