import type { DbClient } from "@bimbelbeta/db";
import {
	contentItem,
	contentPracticeQuestions,
	noteMaterial,
	subject,
	userProgress,
	userSubjectView,
	videoMaterial,
} from "@bimbelbeta/db/schema/subject";
import { and, asc, desc, eq, gt, ilike, inArray, lt, or, sql } from "drizzle-orm";
import { reorderRows } from "@/lib/reorder";
import { escapeLikePattern } from "@/lib/utils";

export type SubjectRow = typeof subject.$inferSelect;

export type SubjectInsert = typeof subject.$inferInsert;

export type SubjectChanges = Partial<SubjectInsert>;

export type SubjectListRow = {
	id: number;
	name: string;
	shortName: string;
	description: string | null;
	order: number;
	category: SubjectRow["category"];
	gradeLevel: number | null;
	totalContent: number;
	totalQuestions: number;
	updatedAt: Date;
	hasViewed: boolean;
};

export type ListSubjectsQuery = {
	limit: number;
	cursor: { order: number; id: number } | null;
	backward: boolean;
	category?: SubjectRow["category"];
	search?: string;
	userId: string;
};

export type SubjectSummaryRow = {
	id: number;
	name: string;
	shortName: string;
	description: string | null;
	order: number;
	category: SubjectRow["category"];
	gradeLevel: number | null;
};

export type ContentListRow = {
	id: number;
	title: string;
	order: number;
	hasVideo: boolean;
	hasNote: boolean;
	hasPracticeQuestions: boolean;
	videoCompleted: boolean | null;
	noteCompleted: boolean | null;
	practiceQuestionsCompleted: boolean | null;
	lastViewedAt: Date | null;
};

export type ListContentItemsQuery = {
	subjectId: number;
	limit: number;
	cursorId: number | null;
	backward: boolean;
	search?: string;
	userId: string;
};

export type ContentDetailRow = {
	id: number;
	title: string;
	order: number;
	subjectId: number;
	subtestOrder: number;
	videoId: number | null;
	videoUrl: string | null;
	videoContent: unknown;
	noteId: number | null;
	noteContent: unknown;
};

export type PracticeQuestionLinkRow = { questionId: number; order: number };

export function createSubjectRepository(client: DbClient) {
	async function getSubjects(query: ListSubjectsQuery): Promise<SubjectListRow[]> {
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

	async function getSubjectSummaryById(subjectId: number): Promise<SubjectSummaryRow | undefined> {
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

	async function getContentItems(query: ListContentItemsQuery): Promise<ContentListRow[]> {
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
					query.cursorId !== null
						? query.backward
							? lt(contentItem.id, query.cursorId)
							: gt(contentItem.id, query.cursorId)
						: undefined,
				),
			)
			.orderBy(query.backward ? desc(contentItem.id) : contentItem.id)
			.limit(query.limit + 1);
	}

	async function getContentDetailById(contentId: number): Promise<ContentDetailRow | undefined> {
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

	async function getPracticeQuestionLinksByContentId(contentItemId: number): Promise<PracticeQuestionLinkRow[]> {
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
			where: inArray(
				subject.id,
				items.map((item) => item.id),
			),
			items,
			touchUpdatedAt: true,
		});
	}

	async function getSubjectCategoryById(subjectId: number): Promise<{ category: SubjectRow["category"] } | undefined> {
		const [row] = await client
			.select({ category: subject.category })
			.from(subject)
			.where(eq(subject.id, subjectId))
			.limit(1);
		return row;
	}

	return {
		getSubjects,
		getSubjectSummaryById,
		getContentItems,
		getContentDetailById,
		getPracticeQuestionLinksByContentId,
		getContentRefById,
		getSubjectRefById,
		createSubject,
		updateSubject,
		deleteSubject,
		updateSubjectOrders,
		getSubjectCategoryById,
	};
}

export type SubjectRepository = ReturnType<typeof createSubjectRepository>;
