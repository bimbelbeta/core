import { canAccessContent } from "@bimbelbeta/contract/common/feature-flags";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { createQuestionRepository } from "@/features/question/repository";
import type { QuestionRepository } from "@/features/question/repository";
import { readTiptapContent } from "@/lib/content-utils";
import { DomainError, withErrorFallback } from "@/lib/domain-error";
import { buildOrderIdCursorPage, decodeOrderIdPage } from "@/lib/pagination/cursor";
import type { PageInput } from "@/lib/pagination/cursor";
import { assertReorderItemsMatch } from "@/lib/reorder";
import { pickDefined } from "@/lib/utils";
import { validateGradeLevel } from "./domain";
import { createSubjectRepository } from "./repository";
import type { SubjectChanges, SubjectRepository, SubjectRow, UpsertProgressInput } from "./repository";

export type MemberListInput = PageInput & {
	category?: SubjectRow["category"];
	search?: string;
};

export type ListContentInput = PageInput & {
	subjectId: number;
	search?: string;
};

export type TrackProgressInput = Omit<UpsertProgressInput, "userId" | "contentItemId"> & {
	contentId: number;
};

export type CreateSubjectInput = {
	name: string;
	shortName: string;
	description?: string | null;
	order?: number;
	category?: SubjectRow["category"];
	gradeLevel?: number | null;
};

export type UpdateSubjectInput = Partial<CreateSubjectInput> & {
	id: number;
};

export type SubjectServiceDependencies = {
	subjectRepository: SubjectRepository;
	questionRepository: QuestionRepository;
};

function contentNotFound() {
	return new DomainError("NOT_FOUND", "Konten tidak ditemukan");
}

function classNotFound() {
	return new DomainError("NOT_FOUND", "Kelas tidak ditemukan");
}

function assertShortNameFree(owner: { id: number } | undefined, shortName: string, id?: number) {
	if (owner && owner.id !== id) {
		throw new DomainError("BAD_REQUEST", `Singkatan "${shortName}" sudah dipakai kelas lain. Gunakan singkatan lain.`);
	}
}

export function createSubjectService({ subjectRepository, questionRepository }: SubjectServiceDependencies) {
	return {
		async getSubjects(input: MemberListInput | undefined, caller: Session["user"]) {
			const { limit, backward, cursorOrderId, hasCursor } = decodeOrderIdPage(input);
			const rows = await subjectRepository.getSubjects({
				limit,
				cursor: cursorOrderId ?? null,
				backward,
				category: input?.category,
				search: input?.search,
				userId: caller.id,
			});
			return buildOrderIdCursorPage(rows, limit, backward, hasCursor);
		},

		async getContentItems(input: ListContentInput, caller: Session["user"]) {
			const targetSubject = await subjectRepository.getSubjectSummaryById(input.subjectId);
			if (!targetSubject) throw classNotFound();

			const { limit, backward, cursorOrderId, hasCursor } = decodeOrderIdPage(input);
			const rows = await subjectRepository.getContentItems({
				subjectId: input.subjectId,
				limit,
				cursor: cursorOrderId ?? null,
				backward,
				search: input.search,
				userId: caller.id,
			});
			const { items, pageInfo } = buildOrderIdCursorPage(rows, limit, backward, hasCursor);

			return {
				subject: targetSubject,
				items,
				pageInfo,
			};
		},

		async getContentDetail(input: { contentId: number }, caller: Session["user"]) {
			const row = await subjectRepository.getContentDetailById(input.contentId);
			if (!row) throw contentNotFound();

			if (!canAccessContent(hasActivePremium(caller.premiumExpiresAt), caller.role, row.subtestOrder, row.order)) {
				throw new DomainError("FORBIDDEN", "Konten ini memerlukan akun premium");
			}

			const [links, nextContent] = await Promise.all([
				subjectRepository.getPracticeQuestionLinksByContentId(input.contentId),
				subjectRepository.getNextContentBySubjectIdAndOrder(row.subjectId, row.order),
			]);
			const questionsById = new Map(
				(links.length > 0
					? await questionRepository.getQuestionsWithChoicesByIds(links.map((link) => link.questionId))
					: []
				).map((entry) => [entry.question.id, entry]),
			);

			const questions = links
				.flatMap((link) => {
					const entry = questionsById.get(link.questionId);
					if (!entry) return [];

					return [
						{
							questionId: link.questionId,
							order: link.order,
							question: readTiptapContent(entry.question.contentJson, entry.question.content),
							discussion: readTiptapContent(entry.question.discussionJson, entry.question.discussion),
							type: entry.question.type,
							essayCorrectAnswer: entry.question.essayCorrectAnswer ?? null,
							answers: entry.choices
								.map((choice) => ({
									id: choice.id,
									content: choice.content,
									code: choice.code,
									isCorrect: choice.isCorrect,
								}))
								.sort((left, right) => left.code.localeCompare(right.code)),
						},
					];
				})
				.sort((left, right) => left.order - right.order);

			return {
				id: row.id,
				title: row.title,
				order: row.order,
				subjectId: row.subjectId,
				video:
					row.videoId && row.videoUrl !== null
						? {
								id: row.videoId,
								videoUrl: row.videoUrl,
								content: row.videoContent,
							}
						: null,
				note: row.noteId
					? {
							id: row.noteId,
							content: row.noteContent,
						}
					: null,
				practiceQuestions: questions.length > 0 ? { questions } : null,
				nextContent: nextContent ?? null,
			};
		},

		async trackContentView(input: { contentId: number }, caller: Session["user"]) {
			const item = await subjectRepository.getContentRefById(input.contentId);
			if (!item) throw contentNotFound();

			await subjectRepository.transaction(async (subjectRepository) => {
				await subjectRepository.deleteRecentView({ userId: caller.id, contentId: input.contentId });
				await subjectRepository.createRecentView({ userId: caller.id, contentId: input.contentId });

				const toDelete = await subjectRepository.getOverflowRecentViewsByUserId(caller.id);
				if (toDelete.length > 0) {
					await subjectRepository.deleteRecentViews(toDelete.map((view) => view.id));
				}
			});

			return { message: "Berhasil mencatat aktivitas" };
		},

		async getRecentViews(caller: Session["user"]) {
			return await subjectRepository.getRecentViewsByUserId(caller.id);
		},

		async trackSubjectView(input: { subjectId: number }, caller: Session["user"]) {
			const targetSubject = await subjectRepository.getSubjectRefById(input.subjectId);
			if (!targetSubject) throw classNotFound();

			await subjectRepository.upsertSubjectView({ userId: caller.id, subjectId: input.subjectId });

			return { message: "Berhasil mencatat aktivitas" };
		},

		async updateContentProgress(input: TrackProgressInput, caller: Session["user"]) {
			const item = await subjectRepository.getContentRefById(input.contentId);
			if (!item) throw contentNotFound();

			await withErrorFallback("Gagal menyimpan progres.", () =>
				subjectRepository.upsertContentProgress({
					userId: caller.id,
					contentItemId: input.contentId,
					videoCompleted: input.videoCompleted,
					noteCompleted: input.noteCompleted,
					practiceQuestionsCompleted: input.practiceQuestionsCompleted,
				}),
			);

			return { message: "Progres berhasil disimpan" };
		},

		async getProgressStats(caller: Session["user"]) {
			const stats = await subjectRepository.countCompletedMaterialsByUserId(caller.id);
			return {
				materialsCompleted: Number(stats?.materialsCompleted ?? 0),
			};
		},

		async createSubject(input: CreateSubjectInput) {
			if (input.gradeLevel !== undefined && input.gradeLevel !== null) {
				const category = input.category ?? "utbk";
				const result = validateGradeLevel(category, input.gradeLevel);
				if (!result.valid) throw new DomainError("BAD_REQUEST", result.message);
			}

			assertShortNameFree(await subjectRepository.getSubjectIdByShortName(input.shortName), input.shortName);

			const created = await subjectRepository.createSubject({
				name: input.name,
				shortName: input.shortName,
				description: input.description ?? null,
				order: input.order ?? 1,
				category: input.category ?? "utbk",
				gradeLevel: input.gradeLevel ?? null,
			});

			if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal membuat kelas");

			return {
				message: "Kelas berhasil dibuat",
				id: created.id,
			};
		},

		async updateSubject(input: UpdateSubjectInput) {
			if (input.gradeLevel !== undefined || input.category !== undefined) {
				const existing =
					input.category === undefined || input.gradeLevel === undefined
						? await subjectRepository.getSubjectCategoryById(input.id)
						: undefined;
				const category = input.category ?? existing?.category;
				const gradeLevel = input.gradeLevel !== undefined ? input.gradeLevel : (existing?.gradeLevel ?? null);

				if (gradeLevel !== null && category) {
					const result = validateGradeLevel(category, gradeLevel);
					if (!result.valid) throw new DomainError("BAD_REQUEST", result.message);
				}
			}

			if (input.shortName !== undefined) {
				const owner = await subjectRepository.getSubjectIdByShortName(input.shortName);
				assertShortNameFree(owner, input.shortName, input.id);
			}

			const updateData: SubjectChanges = {
				...pickDefined({
					name: input.name,
					shortName: input.shortName,
					description: input.description !== undefined ? (input.description ?? null) : undefined,
					order: input.order,
					category: input.category,
					gradeLevel: input.gradeLevel !== undefined ? (input.gradeLevel ?? null) : undefined,
				}),
				updatedAt: new Date(),
			};

			const updated = await subjectRepository.updateSubject(input.id, updateData);
			if (!updated) throw classNotFound();

			return { message: "Kelas berhasil diperbarui" };
		},

		async removeSubject(input: { id: number }) {
			const removed = await subjectRepository.deleteSubject(input.id);
			if (!removed) throw classNotFound();

			return { message: "Kelas berhasil dihapus" };
		},

		async reorderSubjects(input: { items: { id: number; order: number }[] }) {
			await subjectRepository.transaction(async (subjectRepository) => {
				const existing = await subjectRepository.getSubjectIds();
				assertReorderItemsMatch(
					existing.map((row) => row.id),
					input.items,
					"Daftar kelas sudah berubah. Muat ulang halaman lalu coba lagi.",
				);
				if (input.items.length === 0) return;
				await subjectRepository.updateSubjectOrders(input.items);
			});
			return { message: "Urutan kelas berhasil diperbarui" };
		},
	};
}

export const subjectService = createSubjectService({
	subjectRepository: createSubjectRepository(db),
	questionRepository: createQuestionRepository(db),
});
