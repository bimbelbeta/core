import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminQuestionList } from "@/components/admin/question-list";
import { AdminQuestionPickerDialog } from "@/components/admin/question-picker-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { parseOptionalNumber } from "@/lib/search-params";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AdminContentDeleteDialog, AdminContentEditorActions } from "../-components/content-editor-header";
import { QuestionDialog } from "../../questions/-components/question-dialog";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/latihan-soal")({
	staticData: { breadcrumb: "Latihan soal" },
	validateSearch: (search: Record<string, unknown>): { question?: number } => ({
		question: parseOptionalNumber(search.question),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const { question } = Route.useSearch();
	const navigate = Route.useNavigate();
	const queryClient = useQueryClient();
	const [isPickerOpen, setIsPickerOpen] = useState(false);

	const listOptions = orpc.admin.content.listPracticeQuestions.queryOptions({ input: { id: contentId } });
	const practiceQuestions = useQuery(listOptions);

	const refreshQuestions = async () => {
		void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
		await queryClient.invalidateQueries({ queryKey: listOptions.queryKey });
	};

	const addMutation = useMutation(
		orpc.admin.content.addPracticeQuestions.mutationOptions({
			scope: { id: `attach-practice-questions-${contentId}` },
			onSuccess: () => {
				void refreshQuestions();
			},
		}),
	);
	const clearMutation = useMutation(
		orpc.admin.content.clearPracticeQuestions.mutationOptions({ onSuccess: refreshQuestions }),
	);
	const removeMutation = useMutation(
		orpc.admin.content.removePracticeQuestion.mutationOptions({ onSuccess: refreshQuestions }),
	);
	const bulkRemoveMutation = useMutation(
		orpc.admin.content.setPracticeQuestions.mutationOptions({ onSuccess: refreshQuestions }),
	);
	const reorderMutation = useMutation(
		orpc.admin.content.setPracticeQuestions.mutationOptions({
			meta: saveStatusMeta,
			scope: { id: `reorder-practice-questions-${contentId}` },
			onMutate: ({ questionIds }) => {
				queryClient.setQueryData(
					listOptions.queryKey,
					(current) =>
						current && {
							questions: questionIds.flatMap((id) => current.questions.find((item) => item.questionId === id) ?? []),
						},
				);
			},
			onSettled: refreshQuestions,
		}),
	);

	if (practiceQuestions.isLoadingError) {
		return (
			<ErrorState
				title="Latihan soal gagal dimuat"
				error={practiceQuestions.error}
				onRetry={practiceQuestions.refetch}
			/>
		);
	}

	const questions = practiceQuestions.data?.questions ?? [];
	const isEmpty = !practiceQuestions.isPending && questions.length === 0;

	return (
		<Card variant="panel">
			{!isEmpty && (
				<AdminContentEditorActions>
					<AdminContentDeleteDialog
						triggerLabel="Lepas semua"
						title="Lepas semua soal dari konten?"
						description="Soal tetap tersimpan di bank soal."
						confirmLabel="Lepas semua soal"
						onConfirm={async () => {
							await clearMutation.mutateAsync({ id: contentId });
						}}
					/>
					<Button variant="outline" size="xs" onClick={() => setIsPickerOpen(true)}>
						Tambah soal
					</Button>
				</AdminContentEditorActions>
			)}

			<AdminQuestionList
				questions={questions.map(({ questionId, type, content }) => ({ id: questionId, type, content }))}
				owner="konten"
				isPending={practiceQuestions.isPending}
				emptyAction={
					<Button size="xs" onClick={() => setIsPickerOpen(true)}>
						Tambah soal
					</Button>
				}
				renderTitle={(questionId, preview) => (
					<Link
						to="/admin/questions/$questionId"
						params={{ questionId: questionId.toString() }}
						onClick={(event) =>
							openInDialog(event, () => void navigate({ search: { question: questionId }, resetScroll: false }))
						}
						className="line-clamp-2 hover:underline"
					>
						{preview}
					</Link>
				)}
				onRemove={async (questionId) => {
					await removeMutation.mutateAsync({ id: contentId, questionId });
				}}
				onBulkRemove={async (removedIds) => {
					const questionIds = questions.map((item) => item.questionId).filter((id) => !removedIds.includes(id));
					await bulkRemoveMutation.mutateAsync({ id: contentId, questionIds });
				}}
				onReorder={(questionIds) => reorderMutation.mutate({ id: contentId, questionIds })}
			/>

			<QuestionDialog
				questionIds={questions.map((item) => item.questionId)}
				openId={question}
				showQuestion={(questionId, ignoreBlocker) =>
					navigate({ search: { question: questionId }, replace: true, resetScroll: false, ignoreBlocker })
				}
			/>

			<AdminQuestionPickerDialog
				open={isPickerOpen}
				onOpenChange={setIsPickerOpen}
				title="Tambah latihan soal"
				attachedIds={questions.map((question) => question.questionId)}
				onAttach={async (questionId) => {
					await addMutation.mutateAsync({ id: contentId, questionIds: [questionId] });
				}}
				attachedLabel={(questionId) => `Soal #${questionId} sudah ada di konten ini`}
			/>
		</Card>
	);
}
