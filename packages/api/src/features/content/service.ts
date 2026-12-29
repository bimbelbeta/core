import { db } from "@bimbelbeta/db";
import { readTiptapContent } from "@/lib/content-utils";
import { DomainError } from "@/lib/domain-error";
import { assertReorderIdsMatch, assertReorderItemsMatch } from "@/lib/reorder";
import { createContentRepository, runContentTransaction } from "./repository";
import type { ContentRepository, CreateContentInput } from "./repository";

type ContentServiceDependencies = {
	contentRepository: Pick<
		ContentRepository,
		| "createContentWithMaterials"
		| "updateContent"
		| "deleteContent"
		| "updateContentOrders"
		| "upsertVideoMaterial"
		| "deleteVideoMaterialByContentId"
		| "upsertNoteMaterial"
		| "deleteNoteMaterialByContentId"
		| "getContentById"
		| "getContentIdsBySubjectId"
		| "getPracticeQuestionsByContentId"
		| "getChoicesByQuestionIds"
		| "getPracticeQuestionLinksByContentId"
		| "createPracticeQuestionLinks"
		| "deletePracticeQuestionLinksByContentId"
		| "replacePracticeQuestionLinks"
		| "updatePracticeQuestionLinkOrders"
		| "deletePracticeQuestionLinkAndReorder"
	>;
	withTransaction?: <T>(fn: (contentRepository: ContentRepository) => Promise<T>) => Promise<T>;
};

function hasMaterials(input: CreateContentInput): boolean {
	return !!input.video || !!input.note || (input.practiceQuestionIds?.length ?? 0) > 0;
}

export function createContentService({
	contentRepository,
	withTransaction = runContentTransaction,
}: ContentServiceDependencies) {
	return {
		async createContent(input: CreateContentInput) {
			if (!hasMaterials(input)) {
				throw new DomainError(
					"BAD_REQUEST",
					"Konten harus memiliki minimal salah satu: video, catatan, atau latihan soal",
				);
			}
			const { contentId, videoId, noteId } = await contentRepository.createContentWithMaterials(input);
			const createdMaterials: { video?: number; note?: number; practiceQuestions?: number } = {};
			if (input.video) createdMaterials.video = videoId;
			if (input.note) createdMaterials.note = noteId;
			if (input.practiceQuestionIds?.length) {
				createdMaterials.practiceQuestions = input.practiceQuestionIds.length;
			}
			return { contentId, createdMaterials };
		},

		async updateContent(id: number, changes: { title?: string; order?: number }) {
			const updated = await contentRepository.updateContent(id, changes);
			if (!updated) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
		},

		async removeContent(id: number) {
			const removed = await contentRepository.deleteContent(id);
			if (!removed) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
		},

		async reorderContents(subjectId: number, items: { id: number; order: number }[]) {
			await withTransaction(async (contentRepository) => {
				const existing = await contentRepository.getContentIdsBySubjectId(subjectId);
				assertReorderItemsMatch(
					existing.map((item) => item.id),
					items,
					"Daftar konten sudah berubah. Muat ulang halaman lalu coba lagi.",
				);
				if (items.length === 0) return;
				await contentRepository.updateContentOrders(subjectId, items);
			});
		},

		async upsertVideoMaterial(contentItemId: number, video: { videoUrl: string; content: Record<string, unknown> }) {
			if (!video.videoUrl) throw new DomainError("BAD_REQUEST", "URL video wajib diisi");
			const content = await contentRepository.getContentById(contentItemId);
			if (!content) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
			const saved = await contentRepository.upsertVideoMaterial({
				contentItemId,
				videoUrl: video.videoUrl,
				content: video.content,
			});
			if (!saved) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal menyimpan video");
			return { videoId: saved.id };
		},

		async removeVideoMaterial(contentItemId: number) {
			const removed = await contentRepository.deleteVideoMaterialByContentId(contentItemId);
			if (!removed) throw new DomainError("NOT_FOUND", "Video tidak ditemukan");
		},

		async upsertNoteMaterial(contentItemId: number, note: { content: Record<string, unknown> }) {
			const content = await contentRepository.getContentById(contentItemId);
			if (!content) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
			const saved = await contentRepository.upsertNoteMaterial({ contentItemId, content: note.content });
			if (!saved) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal menyimpan catatan");
			return { noteId: saved.id };
		},

		async removeNoteMaterial(contentItemId: number) {
			const removed = await contentRepository.deleteNoteMaterialByContentId(contentItemId);
			if (!removed) throw new DomainError("NOT_FOUND", "Catatan tidak ditemukan");
		},

		async setPracticeQuestions(contentItemId: number, questionIds: number[]) {
			const uniqueQuestionIds = [...new Set(questionIds)];
			await contentRepository.replacePracticeQuestionLinks(
				contentItemId,
				uniqueQuestionIds.map((questionId, index) => ({ contentItemId, questionId, order: index + 1 })),
			);
		},

		async clearPracticeQuestions(contentItemId: number) {
			await contentRepository.deletePracticeQuestionLinksByContentId(contentItemId);
		},

		async getPracticeQuestions(contentItemId: number) {
			const content = await contentRepository.getContentById(contentItemId);
			if (!content) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
			const linkedQuestions = await contentRepository.getPracticeQuestionsByContentId(contentItemId);
			const questionIds = linkedQuestions.map((question) => question.questionId);
			const allChoices = questionIds.length > 0 ? await contentRepository.getChoicesByQuestionIds(questionIds) : [];
			const choicesByQuestionId: Record<number, (typeof allChoices)[number][]> = {};
			for (const choice of allChoices) {
				choicesByQuestionId[choice.questionId] = [...(choicesByQuestionId[choice.questionId] ?? []), choice];
			}
			return {
				questions: linkedQuestions.map((question) => ({
					questionId: question.questionId,
					order: question.order,
					type: question.type,
					content: readTiptapContent(question.contentJson, question.content),
					discussion: readTiptapContent(question.discussionJson, question.discussion),
					tags: question.tags ?? [],
					choices: choicesByQuestionId[question.questionId] ?? [],
				})),
			};
		},

		async removePracticeQuestion(contentItemId: number, questionId: number) {
			const removed = await contentRepository.deletePracticeQuestionLinkAndReorder(contentItemId, questionId);
			if (!removed) throw new DomainError("NOT_FOUND", "Soal di konten ini tidak ditemukan");
		},

		async reorderPracticeQuestions(contentItemId: number, questionIds: number[]) {
			await withTransaction(async (contentRepository) => {
				const content = await contentRepository.getContentById(contentItemId);
				if (!content) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
				const existing = await contentRepository.getPracticeQuestionLinksByContentId(contentItemId);
				assertReorderIdsMatch(
					existing.map((link) => link.questionId),
					questionIds,
					"Daftar soal latihan sudah berubah. Muat ulang halaman lalu coba lagi.",
				);
				if (questionIds.length === 0) return;
				await contentRepository.updatePracticeQuestionLinkOrders(
					contentItemId,
					questionIds.map((questionId, index) => ({ questionId, order: index + 1 })),
				);
			});
		},

		async addPracticeQuestions(contentItemId: number, questionIds: number[]) {
			const content = await contentRepository.getContentById(contentItemId);
			if (!content) throw new DomainError("NOT_FOUND", "Konten tidak ditemukan");
			const existing = await contentRepository.getPracticeQuestionLinksByContentId(contentItemId);
			const existingIds = new Set(existing.map((link) => link.questionId));
			const maxOrder = existing.length > 0 ? Math.max(...existing.map((link) => link.order)) : 0;
			const newQuestionIds = [...new Set(questionIds)].filter((questionId) => !existingIds.has(questionId));
			if (newQuestionIds.length === 0) return { addedCount: 0 };
			await contentRepository.createPracticeQuestionLinks(
				newQuestionIds.map((questionId, index) => ({
					contentItemId,
					questionId,
					order: maxOrder + index + 1,
				})),
			);
			return { addedCount: newQuestionIds.length };
		},
	};
}

export const contentService = createContentService({ contentRepository: createContentRepository(db) });
