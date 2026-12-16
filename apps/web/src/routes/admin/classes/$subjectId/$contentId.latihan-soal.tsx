import { Plus } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AdminQuestionPickerDialog } from "@/components/admin/question-picker-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import Loader from "@/components/shared/loader";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { AdminContentDeleteDialog, AdminContentEditorHeader } from "../-components/content-editor-header";
import { LinkedQuestionsList } from "../-components/linked-questions-list";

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

	const addMutation = useMutation(
		orpc.admin.content.addPracticeQuestions.mutationOptions({
			onSuccess: (result) => {
				toast.success(result.message);
				queryClient.invalidateQueries({
					queryKey: orpc.admin.content.listPracticeQuestions.queryKey({ input: { id: contentId } }),
				});
				queryClient.invalidateQueries({ queryKey: orpc.subject.findContent.queryKey({ input: { contentId } }) });
				handlePickerSuccess();
			},
			onError: (err) => {
				toast.error(err.message);
			},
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
	const excludeIds = questions.map((question) => question.questionId);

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
						onConfirm={() => unlinkAllMutation.mutateAsync({ id: contentId })}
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

			<AdminQuestionPickerDialog
				open={pickerOpen}
				onOpenChange={setPickerOpen}
				title="Tambah Latihan Soal"
				description="Klik soal untuk langsung menambahkannya ke konten ini. Dialog tetap terbuka agar soal berikutnya bisa ditambahkan."
				attachedIds={excludeIds}
				excludeIds={excludeIds}
				isAttaching={addMutation.isPending}
				onAttach={(questionId) => addMutation.mutateAsync({ id: contentId, questionIds: [questionId] })}
				attachedLabel={(questionId) => `Soal #${questionId} sudah ada di konten ini`}
			/>
		</div>
	);
}
