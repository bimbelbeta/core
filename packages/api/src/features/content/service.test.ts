import { describe, expect, mock, test } from "bun:test";
import type { TiptapDocument } from "@/lib/content-utils";
import { DomainError } from "@/lib/domain-error";
import { createContentService } from "./service";

const questionJsonDoc: TiptapDocument = {
	type: "doc",
	content: [{ type: "paragraph", content: [{ type: "text", text: "Doc>" }] }],
};
const discussionJsonDoc: TiptapDocument = {
	type: "doc",
	content: [{ type: "paragraph", content: [{ type: "text", text: "Disc>" }] }],
};
const questionTextWrapped: TiptapDocument = {
	type: "doc",
	content: [{ type: "paragraph", content: [{ type: "text", text: "Question text" }] }],
};
const discussionTextWrapped: TiptapDocument = {
	type: "doc",
	content: [{ type: "paragraph", content: [{ type: "text", text: "Discussion text" }] }],
};

function practiceQuestion(
	questionId: number,
	order: number,
): {
	questionId: number;
	order: number;
	type: "multiple_choice" | "multiple_choice_complex" | "essay";
	content: string;
	contentJson: unknown;
	discussion: string;
	discussionJson: unknown;
	tags: string[] | null;
} {
	return {
		questionId,
		order,
		type: "multiple_choice",
		content: "Question text",
		contentJson: null,
		discussion: "Discussion text",
		discussionJson: null,
		tags: null,
	};
}

function choiceRow(id: number, questionId: number, code: string) {
	return {
		id,
		questionId,
		code,
		content: `Pilihan ${code}`,
		isCorrect: code === "A",
		createdAt: new Date(0),
		updatedAt: new Date(0),
	};
}

function setup() {
	const contentRepository = {
		getContentById: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		createContentWithMaterials: mock(
			async (): Promise<{ contentId: number; videoId: number | undefined; noteId: number | undefined }> => ({
				contentId: 1,
				videoId: undefined,
				noteId: undefined,
			}),
		),
		updateContent: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		deleteContent: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		updateContentOrders: mock(async (_subjectId: number, _items: { id: number; order: number }[]) => {}),
		upsertVideoMaterial: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		deleteVideoMaterialByContentId: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		upsertNoteMaterial: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		deleteNoteMaterialByContentId: mock(async (): Promise<{ id: number } | undefined> => ({ id: 1 })),
		getPracticeQuestionsByContentId: mock(async () => [practiceQuestion(7, 1), practiceQuestion(8, 2)]),
		getChoicesByQuestionIds: mock(async () => [choiceRow(701, 7, "B"), choiceRow(702, 7, "A")]),
		getPracticeQuestionLinksByContentId: mock(async () => [{ questionId: 5, order: 2 }]),
		createPracticeQuestionLinks: mock(async () => {}),
		deletePracticeQuestionLinksByContentId: mock(async () => {}),
		updatePracticeQuestionLinkOrders: mock(async () => {}),
		deletePracticeQuestionLinkAndReorder: mock(async (): Promise<{ questionId: number } | undefined> => ({
			questionId: 1,
		})),
	};
	return { contentRepository, service: createContentService({ contentRepository }) };
}

async function expectDomainError(promise: Promise<unknown>, code: string, message: string) {
	try {
		await promise;
		expect.unreachable();
	} catch (error) {
		expect(error).toBeInstanceOf(DomainError);
		expect(error).toMatchObject({ code, message });
	}
}

describe("content service", () => {
	test("rejects content without any material", async () => {
		const { contentRepository, service } = setup();
		const input = { subjectId: 1, title: "Konten", order: 1 };
		await expectDomainError(
			service.createContent(input),
			"BAD_REQUEST",
			"Konten harus memiliki minimal salah satu: video, catatan, atau latihan soal",
		);
		await expectDomainError(
			service.createContent({ ...input, practiceQuestionIds: [] }),
			"BAD_REQUEST",
			"Konten harus memiliki minimal salah satu: video, catatan, atau latihan soal",
		);
		expect(contentRepository.createContentWithMaterials).not.toHaveBeenCalled();
	});

	test("creates content and reports the ids of its materials", async () => {
		const { contentRepository, service } = setup();
		contentRepository.createContentWithMaterials
			.mockResolvedValueOnce({ contentId: 5, videoId: undefined, noteId: 22 })
			.mockResolvedValueOnce({ contentId: 6, videoId: 33, noteId: undefined });
		const result = await service.createContent({ subjectId: 1, title: "Konten", order: 1, note: { content: {} } });
		expect(result).toEqual({ contentId: 5, createdMaterials: { note: 22 } });
		const videoOnly = await service.createContent({
			subjectId: 1,
			title: "Konten",
			order: 2,
			video: { videoUrl: "https://youtu.be/x", content: {} },
		});
		expect(videoOnly).toEqual({ contentId: 6, createdMaterials: { video: 33 } });
	});

	test("counts practice questions written with the content", async () => {
		const { contentRepository, service } = setup();
		contentRepository.createContentWithMaterials.mockResolvedValueOnce({ contentId: 5, videoId: 11, noteId: 22 });
		const result = await service.createContent({
			subjectId: 1,
			title: "Konten",
			order: 1,
			video: { videoUrl: "https://youtu.be/x", content: {} },
			note: { content: {} },
			practiceQuestionIds: [10, 11],
		});
		expect(result).toEqual({
			contentId: 5,
			createdMaterials: { video: 11, note: 22, practiceQuestions: 2 },
		});
	});

	test("reports a missing content on update", async () => {
		const { contentRepository, service } = setup();
		contentRepository.updateContent.mockResolvedValueOnce(undefined);
		await expectDomainError(service.updateContent(999, { title: "Judul" }), "NOT_FOUND", "Konten tidak ditemukan");
	});

	test("updates the content with the requested changes", async () => {
		const { contentRepository, service } = setup();
		await service.updateContent(5, { title: "Judul baru", order: 9 });
		expect(contentRepository.updateContent).toHaveBeenCalledWith(5, { title: "Judul baru", order: 9 });
	});

	test("reports a missing content on remove", async () => {
		const { contentRepository, service } = setup();
		contentRepository.deleteContent.mockResolvedValueOnce(undefined);
		await expectDomainError(service.removeContent(999), "NOT_FOUND", "Konten tidak ditemukan");
	});

	test("removes the content by its id", async () => {
		const { contentRepository, service } = setup();
		await service.removeContent(5);
		expect(contentRepository.deleteContent).toHaveBeenCalledWith(5);
	});

	test("reorders contents inside their subject", async () => {
		const { contentRepository, service } = setup();
		const items = [
			{ id: 1, order: 2 },
			{ id: 2, order: 1 },
		];
		await service.reorderContents(3, items);
		expect(contentRepository.updateContentOrders).toHaveBeenCalledWith(3, items);
	});

	test("rejects an empty video url before anything is fetched", async () => {
		const { contentRepository, service } = setup();
		await expectDomainError(
			service.upsertVideoMaterial(1, { videoUrl: "", content: {} }),
			"BAD_REQUEST",
			"Video URL wajib diisi",
		);
		expect(contentRepository.getContentById).not.toHaveBeenCalled();
	});

	test("reports a missing content when saving a video", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getContentById.mockResolvedValueOnce(undefined);
		await expectDomainError(
			service.upsertVideoMaterial(1, { videoUrl: "https://youtu.be/x", content: {} }),
			"NOT_FOUND",
			"Konten tidak ditemukan",
		);
		expect(contentRepository.upsertVideoMaterial).not.toHaveBeenCalled();
	});

	test("saves a video material and returns its id", async () => {
		const { contentRepository, service } = setup();
		const result = await service.upsertVideoMaterial(1, { videoUrl: "https://youtu.be/x", content: questionJsonDoc });
		expect(result).toEqual({ videoId: 1 });
		expect(contentRepository.upsertVideoMaterial).toHaveBeenCalledWith({
			contentItemId: 1,
			videoUrl: "https://youtu.be/x",
			content: questionJsonDoc,
		});
	});

	test("reports a failed video material write", async () => {
		const { contentRepository, service } = setup();
		contentRepository.upsertVideoMaterial.mockResolvedValueOnce(undefined);
		await expectDomainError(
			service.upsertVideoMaterial(1, { videoUrl: "https://youtu.be/x", content: {} }),
			"INTERNAL_SERVER_ERROR",
			"Gagal membuat video material",
		);
	});

	test("reports a missing video material on remove", async () => {
		const { contentRepository, service } = setup();
		contentRepository.deleteVideoMaterialByContentId.mockResolvedValueOnce(undefined);
		await expectDomainError(service.removeVideoMaterial(999), "NOT_FOUND", "Video material tidak ditemukan");
	});

	test("removes the video material of a content", async () => {
		const { contentRepository, service } = setup();
		await service.removeVideoMaterial(5);
		expect(contentRepository.deleteVideoMaterialByContentId).toHaveBeenCalledWith(5);
	});

	test("reports a missing content or a failed write when saving a note", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getContentById.mockResolvedValueOnce(undefined);
		await expectDomainError(service.upsertNoteMaterial(1, { content: {} }), "NOT_FOUND", "Konten tidak ditemukan");
		contentRepository.upsertNoteMaterial.mockResolvedValueOnce(undefined);
		await expectDomainError(
			service.upsertNoteMaterial(1, { content: {} }),
			"INTERNAL_SERVER_ERROR",
			"Gagal membuat catatan material",
		);
	});

	test("saves a note material and returns its id", async () => {
		const { contentRepository, service } = setup();
		const result = await service.upsertNoteMaterial(1, { content: questionJsonDoc });
		expect(result).toEqual({ noteId: 1 });
		expect(contentRepository.upsertNoteMaterial).toHaveBeenCalledWith({ contentItemId: 1, content: questionJsonDoc });
	});

	test("reports a missing note material on remove", async () => {
		const { contentRepository, service } = setup();
		contentRepository.deleteNoteMaterialByContentId.mockResolvedValueOnce(undefined);
		await expectDomainError(service.removeNoteMaterial(999), "NOT_FOUND", "Catatan tidak ditemukan");
	});

	test("replaces the linked questions in the given order", async () => {
		const { contentRepository, service } = setup();
		await service.setPracticeQuestions(1, [5, 6]);
		expect(contentRepository.deletePracticeQuestionLinksByContentId).toHaveBeenCalledWith(1);
		expect(contentRepository.createPracticeQuestionLinks).toHaveBeenCalledWith([
			{ contentItemId: 1, questionId: 5, order: 1 },
			{ contentItemId: 1, questionId: 6, order: 2 },
		]);
	});

	test("only clears the links when no question ids are given", async () => {
		const { contentRepository, service } = setup();
		await service.setPracticeQuestions(1, []);
		expect(contentRepository.deletePracticeQuestionLinksByContentId).toHaveBeenCalledWith(1);
		expect(contentRepository.createPracticeQuestionLinks).not.toHaveBeenCalled();
	});

	test("clears all linked questions of a content", async () => {
		const { contentRepository, service } = setup();
		await service.clearPracticeQuestions(1);
		expect(contentRepository.deletePracticeQuestionLinksByContentId).toHaveBeenCalledWith(1);
	});

	test("reports a missing content when listing practice questions", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getContentById.mockResolvedValueOnce(undefined);
		await expectDomainError(service.getPracticeQuestions(999), "NOT_FOUND", "Konten tidak ditemukan");
	});

	test("lists questions in link order with grouped choices and tiptap documents", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getPracticeQuestionsByContentId.mockResolvedValueOnce([
			{ ...practiceQuestion(7, 1), contentJson: questionJsonDoc, content: "{legacy}", tags: ["aljabar"] },
			{ ...practiceQuestion(8, 2), discussionJson: discussionJsonDoc, discussion: "{legacy}" },
		]);
		contentRepository.getChoicesByQuestionIds.mockResolvedValueOnce([
			choiceRow(701, 7, "B"),
			choiceRow(702, 7, "A"),
			choiceRow(703, 8, "A"),
		]);
		const result = await service.getPracticeQuestions(1);
		expect(result).toEqual({
			questions: [
				{
					questionId: 7,
					order: 1,
					type: "multiple_choice",
					content: questionJsonDoc,
					discussion: discussionTextWrapped,
					tags: ["aljabar"],
					choices: [choiceRow(701, 7, "B"), choiceRow(702, 7, "A")],
				},
				{
					questionId: 8,
					order: 2,
					type: "multiple_choice",
					content: questionTextWrapped,
					discussion: discussionJsonDoc,
					tags: [],
					choices: [choiceRow(703, 8, "A")],
				},
			],
		});
	});

	test("returns no questions and skips fetching choices when none are linked", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getPracticeQuestionsByContentId.mockResolvedValueOnce([]);
		expect(await service.getPracticeQuestions(1)).toEqual({ questions: [] });
		expect(contentRepository.getChoicesByQuestionIds).not.toHaveBeenCalled();
	});

	test("reports a missing question link on remove", async () => {
		const { contentRepository, service } = setup();
		contentRepository.deletePracticeQuestionLinkAndReorder.mockResolvedValueOnce(undefined);
		await expectDomainError(service.removePracticeQuestion(1, 9), "NOT_FOUND", "Soal di konten ini tidak ditemukan");
	});

	test("removes a linked question", async () => {
		const { contentRepository, service } = setup();
		await service.removePracticeQuestion(1, 9);
		expect(contentRepository.deletePracticeQuestionLinkAndReorder).toHaveBeenCalledWith(1, 9);
	});

	test("reports a missing content when reordering practice questions", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getContentById.mockResolvedValueOnce(undefined);
		await expectDomainError(service.reorderPracticeQuestions(999, [5, 6]), "NOT_FOUND", "Konten tidak ditemukan");
		expect(contentRepository.updatePracticeQuestionLinkOrders).not.toHaveBeenCalled();
	});

	test("renumbers the given practice questions sequentially", async () => {
		const { contentRepository, service } = setup();
		await service.reorderPracticeQuestions(1, [5, 6]);
		expect(contentRepository.updatePracticeQuestionLinkOrders).toHaveBeenCalledWith(1, [
			{ questionId: 5, order: 1 },
			{ questionId: 6, order: 2 },
		]);
	});

	test("reports a missing content when adding practice questions", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getContentById.mockResolvedValueOnce(undefined);
		await expectDomainError(service.addPracticeQuestions(999, [5]), "NOT_FOUND", "Konten tidak ditemukan");
		expect(contentRepository.createPracticeQuestionLinks).not.toHaveBeenCalled();
	});

	test("adds nothing when every question is already linked", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getPracticeQuestionLinksByContentId.mockResolvedValueOnce([{ questionId: 5, order: 2 }]);
		expect(await service.addPracticeQuestions(1, [5, 5])).toEqual({ addedCount: 0 });
		expect(contentRepository.createPracticeQuestionLinks).not.toHaveBeenCalled();
	});

	test("appends new questions after the highest existing order", async () => {
		const { contentRepository, service } = setup();
		contentRepository.getPracticeQuestionLinksByContentId.mockResolvedValueOnce([
			{ questionId: 5, order: 2 },
			{ questionId: 6, order: 3 },
		]);
		expect(await service.addPracticeQuestions(1, [5, 7, 8])).toEqual({ addedCount: 2 });
		expect(contentRepository.createPracticeQuestionLinks).toHaveBeenCalledWith([
			{ contentItemId: 1, questionId: 7, order: 4 },
			{ contentItemId: 1, questionId: 8, order: 5 },
		]);
	});
});
