import { ListChecksIcon, Plus } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { AdminQuestionPickerDialog } from "@/components/admin/question-picker-dialog";
import { ErrorState } from "@/components/shared/error-state";
import Loader from "@/components/shared/loader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AdminContentDeleteDialog, AdminContentEditorActions } from "../-components/content-editor-header";
import { LinkedQuestionsList } from "../-components/linked-questions-list";
import { QuestionDialog } from "../../questions/-components/question-dialog";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/latihan-soal")({
	staticData: { breadcrumb: "Latihan soal" },
	validateSearch: type({ "question?": "number" }),
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const { question } = Route.useSearch();
	const navigate = Route.useNavigate();
	const queryClient = useQueryClient();
	const [pickerOpen, setPickerOpen] = useState(false);

	// Fetch content for title
	const content = useQuery(
		orpc.subject.findContent.queryOptions({
			input: { contentId },
		}),
	);

	// Fetch linked practice questions
	const practiceQuestions = useQuery(
		orpc.admin.content.listPracticeQuestions.queryOptions({
			input: { id: contentId },
		}),
	);

	const addMutation = useMutation(
		orpc.admin.content.addPracticeQuestions.mutationOptions({
			scope: { id: `attach-practice-questions-${contentId}` },
			onSuccess: (result) => {
				toast.success(result.message);
				void queryClient.invalidateQueries({
					queryKey: orpc.admin.content.listPracticeQuestions.queryKey({ input: { id: contentId } }),
				});
				void queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const unlinkAllMutation = useMutation(
		orpc.admin.content.clearPracticeQuestions.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				void queryClient.invalidateQueries({
					queryKey: orpc.admin.content.listPracticeQuestions.queryKey({
						input: { id: contentId },
					}),
				});
				void queryClient.invalidateQueries({
					queryKey: orpc.subject.key(),
				});
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	if (content.isPending || practiceQuestions.isPending) {
		return <Loader />;
	}

	if (content.isLoadingError) {
		return <ErrorState title="Konten gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (practiceQuestions.isLoadingError) {
		return (
			<ErrorState
				title="Latihan soal gagal dimuat"
				error={practiceQuestions.error}
				onRetry={practiceQuestions.refetch}
			/>
		);
	}

	if (!content.data) throw notFound();

	const questions = practiceQuestions.data?.questions ?? [];
	const hasQuestions = questions.length > 0;

	return (
		<div className="flex flex-col gap-3">
			{hasQuestions && (
				<AdminContentEditorActions>
					<AdminContentDeleteDialog
						triggerLabel="Hapus semua"
						title="Hapus semua latihan soal?"
						description="Semua tautan latihan soal akan dilepas dari konten ini. Soal di bank soal tetap tersimpan."
						confirmLabel="Hapus semua"
						onConfirm={async () => {
							await unlinkAllMutation.mutateAsync({ id: contentId });
						}}
					/>
					<Button type="button" variant="outline" size="xs" onClick={() => setPickerOpen(true)}>
						<Plus className="mr-1 size-4" />
						Tambah soal
					</Button>
				</AdminContentEditorActions>
			)}

			{hasQuestions ? (
				<LinkedQuestionsList
					contentId={contentId}
					questions={questions}
					onOpen={(questionId) => void navigate({ search: { question: questionId }, resetScroll: false })}
				/>
			) : (
				<Card variant="flush">
					<Empty className="min-h-48">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<ListChecksIcon />
							</EmptyMedia>
							<EmptyTitle>Belum ada latihan soal</EmptyTitle>
							<EmptyDescription>Tambahkan soal dari bank soal untuk konten ini.</EmptyDescription>
						</EmptyHeader>
						<Button size="xs" type="button" onClick={() => setPickerOpen(true)}>
							<Plus className="mr-1 size-4" />
							Tambah soal
						</Button>
					</Empty>
				</Card>
			)}

			<QuestionDialog
				questionIds={questions.map((item) => item.questionId)}
				openId={question}
				showQuestion={(questionId, ignoreBlocker) =>
					navigate({ search: { question: questionId }, replace: true, resetScroll: false, ignoreBlocker })
				}
			/>

			<AdminQuestionPickerDialog
				open={pickerOpen}
				onOpenChange={setPickerOpen}
				title="Tambah latihan soal"
				attachedIds={questions.map((question) => question.questionId)}
				onAttach={async (questionId) => {
					await addMutation.mutateAsync({ id: contentId, questionIds: [questionId] });
				}}
				attachedLabel={(questionId) => `Soal #${questionId} sudah ada di konten ini`}
			/>
		</div>
	);
}
