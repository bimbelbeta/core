import { db } from "@bimbelbeta/db";
import type { DbClient } from "@bimbelbeta/db";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import { contentItem, contentPracticeQuestions, noteMaterial, videoMaterial } from "@bimbelbeta/db/schema/subject";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { reorderRows } from "@/lib/reorder";

export type CreateContentInput = {
	subjectId: number;
	title: string;
	order?: number;
	video?: { videoUrl: string; content: Record<string, unknown> };
	note?: { content: Record<string, unknown> };
	practiceQuestionIds?: number[];
};

export function createContentRepository(client: DbClient) {
	return {
		async getContentById(id: number) {
			const [content] = await client
				.select({ id: contentItem.id })
				.from(contentItem)
				.where(eq(contentItem.id, id))
				.limit(1);
			return content;
		},

		async getContentIdsBySubjectId(subjectId: number) {
			return client.select({ id: contentItem.id }).from(contentItem).where(eq(contentItem.subjectId, subjectId));
		},

		async createContent(values: { subjectId: number; title: string; order?: number }): Promise<{ id: number }> {
			const lastPosition = sql`(SELECT COALESCE(MAX(${contentItem.order}), 0) + 1 FROM ${contentItem} WHERE ${eq(contentItem.subjectId, values.subjectId)})`;
			const [created] = await client
				.insert(contentItem)
				.values({ ...values, order: values.order ?? lastPosition })
				.returning();
			if (!created) throw new Error("Insert returned no row");
			return created;
		},

		async createContentWithMaterials(input: CreateContentInput): Promise<{
			contentId: number;
			videoId: number | undefined;
			noteId: number | undefined;
		}> {
			return client.transaction(async (tx) => {
				const contentRepository = createContentRepository(tx);
				const content = await contentRepository.createContent({
					subjectId: input.subjectId,
					title: input.title,
					order: input.order,
				});
				const video = input.video
					? await contentRepository.createVideoMaterial({
							contentItemId: content.id,
							videoUrl: input.video.videoUrl,
							content: input.video.content,
						})
					: undefined;
				const note = input.note
					? await contentRepository.createNoteMaterial({ contentItemId: content.id, content: input.note.content })
					: undefined;
				if (input.practiceQuestionIds?.length) {
					await contentRepository.createPracticeQuestionLinks(
						input.practiceQuestionIds.map((questionId, index) => ({
							contentItemId: content.id,
							questionId,
							order: index + 1,
						})),
					);
				}
				return { contentId: content.id, videoId: video?.id, noteId: note?.id };
			});
		},

		async updateContent(id: number, changes: { title?: string; order?: number }): Promise<{ id: number } | undefined> {
			const [updated] = await client
				.update(contentItem)
				.set({ ...changes, updatedAt: new Date() })
				.where(eq(contentItem.id, id))
				.returning();
			return updated;
		},

		async deleteContent(id: number): Promise<{ id: number } | undefined> {
			const [removed] = await client.delete(contentItem).where(eq(contentItem.id, id)).returning();
			return removed;
		},

		async updateContentOrders(subjectId: number, items: { id: number; order: number }[]) {
			await reorderRows(client, {
				table: contentItem,
				idColumn: contentItem.id,
				orderColumn: contentItem.order,
				where: and(
					eq(contentItem.subjectId, subjectId),
					inArray(
						contentItem.id,
						items.map((item) => item.id),
					),
				),
				items,
				touchUpdatedAt: true,
			});
		},

		async createVideoMaterial(values: {
			contentItemId: number;
			videoUrl: string;
			content: Record<string, unknown>;
		}): Promise<{ id: number }> {
			const [video] = await client.insert(videoMaterial).values(values).returning();
			if (!video) throw new Error("Insert returned no row");
			return video;
		},

		async upsertVideoMaterial(values: {
			contentItemId: number;
			videoUrl: string;
			content: Record<string, unknown>;
		}): Promise<{ id: number } | undefined> {
			const [video] = await client
				.insert(videoMaterial)
				.values(values)
				.onConflictDoUpdate({
					target: videoMaterial.contentItemId,
					set: { videoUrl: values.videoUrl, content: values.content, updatedAt: new Date() },
				})
				.returning();
			return video;
		},

		async deleteVideoMaterialByContentId(contentItemId: number): Promise<{ id: number } | undefined> {
			const [removed] = await client
				.delete(videoMaterial)
				.where(eq(videoMaterial.contentItemId, contentItemId))
				.returning();
			return removed;
		},

		async createNoteMaterial(values: {
			contentItemId: number;
			content: Record<string, unknown>;
		}): Promise<{ id: number }> {
			const [note] = await client.insert(noteMaterial).values(values).returning();
			if (!note) throw new Error("Insert returned no row");
			return note;
		},

		async upsertNoteMaterial(values: {
			contentItemId: number;
			content: Record<string, unknown>;
		}): Promise<{ id: number } | undefined> {
			const [note] = await client
				.insert(noteMaterial)
				.values(values)
				.onConflictDoUpdate({
					target: noteMaterial.contentItemId,
					set: { content: values.content, updatedAt: new Date() },
				})
				.returning();
			return note;
		},

		async deleteNoteMaterialByContentId(contentItemId: number): Promise<{ id: number } | undefined> {
			const [removed] = await client
				.delete(noteMaterial)
				.where(eq(noteMaterial.contentItemId, contentItemId))
				.returning();
			return removed;
		},

		async getPracticeQuestionsByContentId(contentItemId: number) {
			return client
				.select({
					questionId: contentPracticeQuestions.questionId,
					order: contentPracticeQuestions.order,
					type: question.type,
					content: question.content,
					contentJson: question.contentJson,
					discussion: question.discussion,
					discussionJson: question.discussionJson,
					tags: question.tags,
				})
				.from(contentPracticeQuestions)
				.innerJoin(question, eq(contentPracticeQuestions.questionId, question.id))
				.where(eq(contentPracticeQuestions.contentItemId, contentItemId))
				.orderBy(asc(contentPracticeQuestions.order));
		},

		async getChoicesByQuestionIds(questionIds: number[]) {
			return client
				.select()
				.from(questionChoice)
				.where(inArray(questionChoice.questionId, questionIds))
				.orderBy(questionChoice.code);
		},

		async getPracticeQuestionLinksByContentId(contentItemId: number) {
			return client
				.select({ questionId: contentPracticeQuestions.questionId, order: contentPracticeQuestions.order })
				.from(contentPracticeQuestions)
				.where(eq(contentPracticeQuestions.contentItemId, contentItemId))
				.orderBy(asc(contentPracticeQuestions.order));
		},

		async createPracticeQuestionLinks(links: { contentItemId: number; questionId: number; order: number }[]) {
			await client.insert(contentPracticeQuestions).values(links);
		},

		async deletePracticeQuestionLinksByContentId(contentItemId: number) {
			await client.delete(contentPracticeQuestions).where(eq(contentPracticeQuestions.contentItemId, contentItemId));
		},

		async deletePracticeQuestionLink(contentItemId: number, questionId: number) {
			const [removed] = await client
				.delete(contentPracticeQuestions)
				.where(
					and(
						eq(contentPracticeQuestions.contentItemId, contentItemId),
						eq(contentPracticeQuestions.questionId, questionId),
					),
				)
				.returning();
			return removed;
		},

		async updatePracticeQuestionLinkOrders(contentItemId: number, links: { questionId: number; order: number }[]) {
			await reorderRows(client, {
				table: contentPracticeQuestions,
				idColumn: contentPracticeQuestions.questionId,
				orderColumn: contentPracticeQuestions.order,
				where: and(
					eq(contentPracticeQuestions.contentItemId, contentItemId),
					inArray(
						contentPracticeQuestions.questionId,
						links.map((link) => link.questionId),
					),
				),
				items: links.map((link) => ({ id: link.questionId, order: link.order })),
			});
		},

		async deletePracticeQuestionLinkAndReorder(
			contentItemId: number,
			questionId: number,
		): Promise<{ questionId: number } | undefined> {
			return client.transaction(async (tx) => {
				const contentRepository = createContentRepository(tx);
				const removed = await contentRepository.deletePracticeQuestionLink(contentItemId, questionId);
				if (!removed) return undefined;
				const remaining = await contentRepository.getPracticeQuestionLinksByContentId(contentItemId);
				if (remaining.length > 0) {
					await contentRepository.updatePracticeQuestionLinkOrders(
						contentItemId,
						remaining.map((link, index) => ({ questionId: link.questionId, order: index + 1 })),
					);
				}
				return removed;
			});
		},

		async replacePracticeQuestionLinks(
			contentItemId: number,
			links: { contentItemId: number; questionId: number; order: number }[],
		) {
			await client.transaction(async (tx) => {
				await tx.delete(contentPracticeQuestions).where(eq(contentPracticeQuestions.contentItemId, contentItemId));
				if (links.length > 0) {
					await tx.insert(contentPracticeQuestions).values(links);
				}
			});
		},
	};
}

export type ContentRepository = ReturnType<typeof createContentRepository>;

export const runContentTransaction = <T>(fn: (contentRepository: ContentRepository) => Promise<T>): Promise<T> =>
	db.transaction((tx) => fn(createContentRepository(tx)));
