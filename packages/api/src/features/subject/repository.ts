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
import { and, asc, desc, eq, gt, ilike, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import { reorderRows } from "@/lib/reorder";
import { escapeLikePattern, pickDefined } from "@/lib/utils";

export type SubjectRow = typeof subject.$inferSelect;
export type SubjectInsert = typeof subject.$inferInsert;
export type SubjectChanges = Partial<SubjectInsert>;

type ListSubjectsQuery = {
	limit: number;
	cursor: { order: number; id: number } | null;
	backward: boolean;
	category?: SubjectRow["category"];
	search?: string;
	userId: string;
};

type ListContentItemsQuery = {
	subjectId: number;
	limit: number;
	cursor: { order: number; id: number } | null;
	backward: boolean;
	search?: string;
	userId: string;
};

export function createSubjectRepository(client: DbClient) {
	async function getSubjects(query: ListSubjectsQuery) {
		return client
			.select({
				id: subject.id,
				name: subject.name,
				shortName: subject.shortName,
				description: subject.description,
				order: subject.order,
				category: subject.category,
				gradeLevel: subject.gradeLevel,
				totalContent: sql<number>`COUNT(${contentItem.id})::int`,
				totalQuestions: sql<number>`(
					SELECT COUNT(*) FROM ${contentPracticeQuestions}
					INNER JOIN ${contentItem} ci ON ci.id = ${contentPracticeQuestions.contentItemId}
					WHERE ci.subject_id = ${subject.id}
				)::int`,
				updatedAt: subject.updatedAt,
				hasViewed: sql<boolean>`EXISTS(
					SELECT 1 FROM ${userSubjectView}
					WHERE ${userSubjectView.userId} = ${query.userId}
					AND ${userSubjectView.subjectId} = ${subject.id}
				)`,
			})
			.from(subject)
			.leftJoin(contentItem, eq(contentItem.subjectId, subject.id))
			.where(
				and(
					query.category ? eq(subject.category, query.category) : undefined,
					query.search ? ilike(subject.name, `%${escapeLikePattern(query.search)}%`) : undefined,
					query.cursor
						? query.backward
							? or(
									lt(subject.order, query.cursor.order),
									and(eq(subject.order, query.cursor.order), lt(subject.id, query.cursor.id)),
								)
							: or(
									gt(subject.order, query.cursor.order),
									and(eq(subject.order, query.cursor.order), gt(subject.id, query.cursor.id)),
								)
						: undefined,
				),
			)
			.groupBy(
				subject.id,
				subject.name,
				subject.shortName,
				subject.description,
				subject.order,
				subject.category,
				subject.gradeLevel,
				subject.updatedAt,
			)
			.orderBy(...(query.backward ? [desc(subject.order), desc(subject.id)] : [asc(subject.order), asc(subject.id)]))
			.limit(query.limit + 1);
	}

	async function getSubjectsByCategories(categories: SubjectRow["category"][]) {
		return client
			.select({
				id: subject.id,
				name: subject.name,
				shortName: subject.shortName,
				order: subject.order,
				category: subject.category,
			})
			.from(subject)
			.where(inArray(subject.category, categories));
	}

	async function getUnwatchedVideosBySubjectIdsAndUserId(subjectIds: number[], userId: string) {
		return client
			.select({
				contentId: contentItem.id,
				title: contentItem.title,
				subjectId: contentItem.subjectId,
				order: contentItem.order,
			})
			.from(contentItem)
			.innerJoin(videoMaterial, eq(videoMaterial.contentItemId, contentItem.id))
			.leftJoin(userProgress, and(eq(userProgress.contentItemId, contentItem.id), eq(userProgress.userId, userId)))
			.where(and(inArray(contentItem.subjectId, subjectIds), sql`${userProgress.videoCompleted} IS NOT TRUE`))
			.orderBy(asc(contentItem.order), asc(contentItem.id));
	}

	async function getSubjectSummaryById(subjectId: number) {
		const [row] = await client
			.select({
				id: subject.id,
				name: subject.name,
				shortName: subject.shortName,
				description: subject.description,
				order: subject.order,
				category: subject.category,
				gradeLevel: subject.gradeLevel,
			})
			.from(subject)
			.where(eq(subject.id, subjectId))
			.limit(1);
		return row;
	}

	async function getContentItems(query: ListContentItemsQuery) {
		return client
			.select({
				id: contentItem.id,
				title: contentItem.title,
				order: contentItem.order,
				hasVideo: sql<boolean>`${videoMaterial.id} IS NOT NULL`,
				hasNote: sql<boolean>`${noteMaterial.id} IS NOT NULL`,
				hasPracticeQuestions: sql<boolean>`EXISTS(
					SELECT 1 FROM ${contentPracticeQuestions}
					WHERE ${contentPracticeQuestions.contentItemId} = ${contentItem.id}
				)`,
				videoCompleted: userProgress.videoCompleted,
				noteCompleted: userProgress.noteCompleted,
				practiceQuestionsCompleted: userProgress.practiceQuestionsCompleted,
				lastViewedAt: userProgress.lastViewedAt,
			})
			.from(contentItem)
			.leftJoin(videoMaterial, eq(videoMaterial.contentItemId, contentItem.id))
			.leftJoin(noteMaterial, eq(noteMaterial.contentItemId, contentItem.id))
			.leftJoin(
				userProgress,
				and(eq(userProgress.contentItemId, contentItem.id), eq(userProgress.userId, query.userId)),
			)
			.where(
				and(
					eq(contentItem.subjectId, query.subjectId),
					query.search ? ilike(contentItem.title, `%${escapeLikePattern(query.search)}%`) : undefined,
					query.cursor
						? query.backward
							? or(
									lt(contentItem.order, query.cursor.order),
									and(eq(contentItem.order, query.cursor.order), lt(contentItem.id, query.cursor.id)),
								)
							: or(
									gt(contentItem.order, query.cursor.order),
									and(eq(contentItem.order, query.cursor.order), gt(contentItem.id, query.cursor.id)),
								)
						: undefined,
				),
			)
			.orderBy(
				...(query.backward
					? [desc(contentItem.order), desc(contentItem.id)]
					: [asc(contentItem.order), asc(contentItem.id)]),
			)
			.limit(query.limit + 1);
	}

	async function getContentDetailById(contentId: number) {
		const [row] = await client
			.select({
				id: contentItem.id,
				title: contentItem.title,
				order: contentItem.order,
				subjectId: contentItem.subjectId,
				subtestOrder: subject.order,
				videoId: videoMaterial.id,
				videoUrl: videoMaterial.videoUrl,
				videoContent: videoMaterial.content,
				noteId: noteMaterial.id,
				noteContent: noteMaterial.content,
			})
			.from(contentItem)
			.innerJoin(subject, eq(subject.id, contentItem.subjectId))
			.leftJoin(videoMaterial, eq(videoMaterial.contentItemId, contentItem.id))
			.leftJoin(noteMaterial, eq(noteMaterial.contentItemId, contentItem.id))
			.where(eq(contentItem.id, contentId))
			.limit(1);
		return row;
	}

	async function getNextContentBySubjectIdAndOrder(subjectId: number, order: number) {
		const hasPracticeQuestions = sql<boolean>`EXISTS(
			SELECT 1 FROM ${contentPracticeQuestions}
			WHERE ${contentPracticeQuestions.contentItemId} = ${contentItem.id}
		)`;
		const [row] = await client
			.select({
				id: contentItem.id,
				hasVideo: sql<boolean>`${videoMaterial.id} IS NOT NULL`,
				hasNote: sql<boolean>`${noteMaterial.id} IS NOT NULL`,
				hasPracticeQuestions,
			})
			.from(contentItem)
			.leftJoin(videoMaterial, eq(videoMaterial.contentItemId, contentItem.id))
			.leftJoin(noteMaterial, eq(noteMaterial.contentItemId, contentItem.id))
			.where(
				and(
					eq(contentItem.subjectId, subjectId),
					gt(contentItem.order, order),
					or(isNotNull(videoMaterial.id), isNotNull(noteMaterial.id), hasPracticeQuestions),
				),
			)
			.orderBy(asc(contentItem.order))
			.limit(1);
		return row;
	}

	async function getPracticeQuestionLinksByContentId(contentItemId: number) {
		return client
			.select({
				questionId: contentPracticeQuestions.questionId,
				order: contentPracticeQuestions.order,
			})
			.from(contentPracticeQuestions)
			.where(eq(contentPracticeQuestions.contentItemId, contentItemId))
			.orderBy(contentPracticeQuestions.order);
	}

	async function getContentRefById(contentId: number): Promise<{ id: number } | undefined> {
		const [row] = await client
			.select({ id: contentItem.id })
			.from(contentItem)
			.where(eq(contentItem.id, contentId))
			.limit(1);
		return row;
	}

	async function getSubjectIds(): Promise<{ id: number }[]> {
		return client.select({ id: subject.id }).from(subject);
	}

	async function getSubjectRefById(subjectId: number): Promise<{ id: number } | undefined> {
		const [row] = await client.select({ id: subject.id }).from(subject).where(eq(subject.id, subjectId)).limit(1);
		return row;
	}

	async function createSubject(values: SubjectInsert): Promise<SubjectRow | undefined> {
		const [row] = await client.insert(subject).values(values).returning();
		return row;
	}

	async function updateSubject(subjectId: number, changes: SubjectChanges): Promise<SubjectRow | undefined> {
		const [row] = await client.update(subject).set(changes).where(eq(subject.id, subjectId)).returning();
		return row;
	}

	async function deleteSubject(subjectId: number): Promise<SubjectRow | undefined> {
		const [row] = await client.delete(subject).where(eq(subject.id, subjectId)).returning();
		return row;
	}

	async function updateSubjectOrders(items: { id: number; order: number }[]): Promise<void> {
		await reorderRows(client, {
			table: subject,
			idColumn: subject.id,
			orderColumn: subject.order,
			where: inArray(
				subject.id,
				items.map((item) => item.id),
			),
			items,
			touchUpdatedAt: true,
		});
	}

	async function getSubjectIdByShortName(shortName: string): Promise<{ id: number } | undefined> {
		const [row] = await client
			.select({ id: subject.id })
			.from(subject)
			.where(eq(subject.shortName, shortName))
			.limit(1);
		return row;
	}

	async function getSubjectCategoryById(
		subjectId: number,
	): Promise<{ category: SubjectRow["category"]; gradeLevel: SubjectRow["gradeLevel"] } | undefined> {
		const [row] = await client
			.select({ category: subject.category, gradeLevel: subject.gradeLevel })
			.from(subject)
			.where(eq(subject.id, subjectId))
			.limit(1);
		return row;
	}

	async function getRecentViewsByUserId(userId: string): Promise<RecentViewRow[]> {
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

	async function createRecentView(input: { userId: string; contentId: number }): Promise<void> {
		await client.insert(recentContentView).values({
			userId: input.userId,
			contentItemId: input.contentId,
		});
	}

	async function getOverflowRecentViewsByUserId(userId: string): Promise<{ id: number }[]> {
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

	async function upsertContentProgress(input: UpsertProgressInput): Promise<void> {
		const now = new Date();
		const updateData = {
			...pickDefined({
				videoCompleted: input.videoCompleted,
				noteCompleted: input.noteCompleted,
				practiceQuestionsCompleted: input.practiceQuestionsCompleted,
			}),
			lastViewedAt: now,
			updatedAt: now,
		};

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

	async function countCompletedMaterialsByUserId(userId: string): Promise<{ materialsCompleted: number } | undefined> {
		const [row] = await client
			.select({
				materialsCompleted: sql<number>`COUNT(DISTINCT CASE WHEN ${userProgress.videoCompleted} = true OR ${userProgress.noteCompleted} = true OR ${userProgress.practiceQuestionsCompleted} = true THEN ${userProgress.contentItemId} END)`,
			})
			.from(userProgress)
			.where(eq(userProgress.userId, userId));
		return row;
	}

	async function transaction<T>(fn: (subjectRepository: SubjectRepository) => Promise<T>): Promise<T> {
		return await client.transaction((tx) => fn(createSubjectRepository(tx)));
	}

	return {
		getSubjects,
		getSubjectsByCategories,
		getUnwatchedVideosBySubjectIdsAndUserId,
		getSubjectSummaryById,
		getContentItems,
		getContentDetailById,
		getNextContentBySubjectIdAndOrder,
		getPracticeQuestionLinksByContentId,
		getContentRefById,
		getSubjectIds,
		getSubjectRefById,
		createSubject,
		updateSubject,
		deleteSubject,
		updateSubjectOrders,
		getSubjectIdByShortName,
		getSubjectCategoryById,
		getRecentViewsByUserId,
		deleteRecentView,
		createRecentView,
		getOverflowRecentViewsByUserId,
		deleteRecentViews,
		upsertSubjectView,
		upsertContentProgress,
		countCompletedMaterialsByUserId,
		transaction,
	};
}

export type SubjectRepository = ReturnType<typeof createSubjectRepository>;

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
