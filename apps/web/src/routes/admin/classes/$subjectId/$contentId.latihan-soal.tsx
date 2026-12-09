import { Plus } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import Loader from "@/components/shared/loader";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AdminContentDeleteDialog, AdminContentEditorHeader } from "../-components/content-editor-header";
import { LinkedQuestionsList } from "../-components/linked-questions-list";
import { QuestionPickerDialog } from "../-components/question-picker-dialog";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId/latihan-soal")({
	staticData: { breadcrumb: "Latihan Soal" },
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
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

	const unlinkAllMutation = useMutation(
		orpc.admin.content.clearPracticeQuestions.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({
					queryKey: orpc.admin.content.listPracticeQuestions.queryKey({
						input: { id: contentId },
					}),
				});
				queryClient.invalidateQueries({
					queryKey: orpc.subject.findContent.queryKey({
						input: { contentId },
					}),
				});
			},
			onError: (error) => {
				toast.error(error.message || "Gagal menghapus latihan soal");
			},
		}),
	);

	const handlePickerSuccess = () => {
		// Picker will invalidate queries on success
	};

	if (content.isPending || practiceQuestions.isPending) {
		return <Loader />;
	}

	if (content.isError) {
		return <Typography tone="destructive">Error: {content.error.message}</Typography>;
	}

	if (!content.data) return notFound();

	const questions = practiceQuestions.data?.questions ?? [];
	const hasQuestions = questions.length > 0;
	const excludeIds = questions.map((q) => q.questionId);

	return (
		<div className="flex flex-col gap-3">
			<AdminContentEditorHeader title="Edit Latihan Soal">
				<Button type="button" variant="outline" size="xs" onClick={() => setPickerOpen(true)}>
					<Plus className="mr-1 size-4" />
					Tambah soal
				</Button>
				{hasQuestions && (
					<AdminContentDeleteDialog
						triggerLabel="Hapus Semua"
						title="Hapus Semua Latihan Soal?"
						description="Apakah Anda yakin ingin menghapus semua latihan soal dari konten ini? Soal tidak akan dihapus dari bank soal."
						confirmLabel="Hapus Semua"
						isPending={unlinkAllMutation.isPending}
						onConfirm={() => unlinkAllMutation.mutate({ id: contentId })}
					/>
				)}
			</AdminContentEditorHeader>

			<hr />

			{hasQuestions ? (
				<LinkedQuestionsList contentId={contentId} questions={questions} />
			) : (
				<div className="flex flex-col items-center justify-center gap-3 py-10">
					<EmptyState title="Belum ada latihan soal" desc="Tambahkan soal dari bank soal untuk konten ini" />
					<Button size="xs" type="button" onClick={() => setPickerOpen(true)}>
						<Plus className="mr-1 size-4" />
						Tambah soal
					</Button>
				</div>
			)}

			<QuestionPickerDialog
				open={pickerOpen}
				onOpenChange={setPickerOpen}
				onSuccess={handlePickerSuccess}
				contentId={contentId}
				excludeIds={excludeIds}
			/>
		</div>
	);
}
