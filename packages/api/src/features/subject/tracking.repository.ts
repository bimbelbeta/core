import type { DbClient } from "@bimbelbeta/db";
import {
	contentItem,
	contentPracticeQuestions,
	noteMaterial,
	recentContentView,
	subject,
	userProgress,
	userSubjectView,
	videoMaterial,
} from "@bimbelbeta/db/schema/subject";
import { and, desc, eq, inArray, sql } from "drizzle-orm";

export type RecentViewRow = {
	viewedAt: Date;
	contentId: number;
	contentTitle: string;
	subjectId: number;
	subjectName: string;
	subjectShortName: string;
	hasVideo: boolean;
	hasNote: boolean;
	hasPracticeQuestions: boolean;
};

export type UpsertProgressInput = {
	userId: string;
	contentItemId: number;
	videoCompleted?: boolean;
	noteCompleted?: boolean;
	practiceQuestionsCompleted?: boolean;
};

export function createSubjectTrackingRepository(client: DbClient) {
	async function listRecentViews(userId: string): Promise<RecentViewRow[]> {
		return client
			.select({
				viewedAt: recentContentView.viewedAt,
				contentId: contentItem.id,
				contentTitle: contentItem.title,
				subjectId: subject.id,
				subjectName: subject.name,
				subjectShortName: subject.shortName,
				hasVideo: sql<boolean>`${videoMaterial.id} IS NOT NULL`,
				hasNote: sql<boolean>`${noteMaterial.id} IS NOT NULL`,
				hasPracticeQuestions: sql<boolean>`EXISTS(
					SELECT 1 FROM ${contentPracticeQuestions}
					WHERE ${contentPracticeQuestions.contentItemId} = ${contentItem.id}
				)`,
			})
			.from(recentContentView)
			.innerJoin(contentItem, eq(contentItem.id, recentContentView.contentItemId))
			.innerJoin(subject, eq(subject.id, contentItem.subjectId))
			.leftJoin(videoMaterial, eq(videoMaterial.contentItemId, contentItem.id))
			.leftJoin(noteMaterial, eq(noteMaterial.contentItemId, contentItem.id))
			.where(eq(recentContentView.userId, userId))
			.orderBy(desc(recentContentView.viewedAt))
			.limit(5);
	}

	async function deleteRecentView(input: { userId: string; contentId: number }): Promise<void> {
		await client
			.delete(recentContentView)
			.where(and(eq(recentContentView.userId, input.userId), eq(recentContentView.contentItemId, input.contentId)));
	}

	async function insertRecentView(input: { userId: string; contentId: number }): Promise<void> {
		await client.insert(recentContentView).values({
			userId: input.userId,
			contentItemId: input.contentId,
		});
	}

	async function listRecentViewOverflow(userId: string): Promise<{ id: number }[]> {
		return client
			.select({ id: recentContentView.id })
			.from(recentContentView)
			.where(eq(recentContentView.userId, userId))
			.orderBy(desc(recentContentView.viewedAt))
			.offset(5);
	}

	async function deleteRecentViews(ids: number[]): Promise<void> {
		await client.delete(recentContentView).where(inArray(recentContentView.id, ids));
	}

	async function upsertSubjectView(input: { userId: string; subjectId: number }): Promise<void> {
		await client
			.insert(userSubjectView)
			.values({
				userId: input.userId,
				subjectId: input.subjectId,
			})
			.onConflictDoUpdate({
				target: [userSubjectView.userId, userSubjectView.subjectId],
				set: { viewedAt: new Date(), updatedAt: new Date() },
			});
	}

	async function upsertProgress(input: UpsertProgressInput): Promise<void> {
		const updateData: {
			videoCompleted?: boolean;
			noteCompleted?: boolean;
			practiceQuestionsCompleted?: boolean;
			lastViewedAt: Date;
			updatedAt: Date;
		} = {
			lastViewedAt: new Date(),
			updatedAt: new Date(),
		};

		if (input.videoCompleted !== undefined) updateData.videoCompleted = input.videoCompleted;
		if (input.noteCompleted !== undefined) updateData.noteCompleted = input.noteCompleted;
		if (input.practiceQuestionsCompleted !== undefined)
			updateData.practiceQuestionsCompleted = input.practiceQuestionsCompleted;

		await client
			.insert(userProgress)
			.values({
				userId: input.userId,
				contentItemId: input.contentItemId,
				...updateData,
			})
			.onConflictDoUpdate({
				target: [userProgress.userId, userProgress.contentItemId],
				set: updateData,
			});
	}

	async function countCompletedMaterials(userId: string): Promise<{ materialsCompleted: number } | undefined> {
		const [row] = await client
			.select({
				materialsCompleted: sql<number>`COUNT(DISTINCT CASE WHEN ${userProgress.videoCompleted} = true OR ${userProgress.noteCompleted} = true OR ${userProgress.practiceQuestionsCompleted} = true THEN ${userProgress.contentItemId} END)`,
			})
			.from(userProgress)
			.where(eq(userProgress.userId, userId));
		return row;
	}

	async function transaction<T>(fn: (repository: SubjectTrackingRepository) => Promise<T>): Promise<T> {
		return await client.transaction((tx) => fn(createSubjectTrackingRepository(tx)));
	}

	return {
		listRecentViews,
		deleteRecentView,
		insertRecentView,
		listRecentViewOverflow,
		deleteRecentViews,
		upsertSubjectView,
		upsertProgress,
		countCompletedMaterials,
		transaction,
	};
}

export type SubjectTrackingRepository = ReturnType<typeof createSubjectTrackingRepository>;
