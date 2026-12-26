import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { Trash } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHandle, SortableList } from "@/components/ui/sortable-list";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { QUESTION_TYPE_BADGE, QUESTION_TYPE_LABELS } from "@/lib/schemas";

interface LinkedQuestion {
	questionId: number;
	order: number;
	type: QuestionType;
	content: unknown;
	discussion: unknown;
	tags: string[];
	choices: {
		id: number;
		questionId: number;
		code: string;
		content: string;
		isCorrect: boolean;
	}[];
}

interface LinkedQuestionsListProps {
	contentId: number;
	questions: LinkedQuestion[];
	onOpen: (questionId: number) => void;
}

function LinkedQuestionItem({
	question,
	contentId,
	onOpen,
	onRemoveSuccess,
}: {
	question: LinkedQuestion;
	contentId: number;
	onOpen: (questionId: number) => void;
	onRemoveSuccess: () => void;
}) {
	const removeMutation = useMutation(
		orpc.admin.content.removePracticeQuestion.mutationOptions({
			onSuccess: (result) => {
				toast.success(result.message);
				onRemoveSuccess();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<div className="bg-background hover:bg-muted/50 relative flex items-start gap-3 rounded-lg border p-3 transition-colors">
			<Link
				to="/admin/questions/$questionId"
				params={{ questionId: question.questionId.toString() }}
				onClick={(event) => openInDialog(event, () => onOpen(question.questionId))}
				aria-label={`Buka soal ${question.questionId}`}
				className="focus-visible:ring-ring/50 absolute inset-0 z-1 rounded-lg outline-none focus-visible:ring-2"
			/>
			<SortableHandle variant="inline" className="relative z-10 mt-1" />

			<div className="min-w-0 flex-1 space-y-2">
				<div className="flex items-start gap-2">
					<div className="line-clamp-2 min-w-0 flex-1 text-sm [&_*]:!m-0 [&_p]:line-clamp-2">
						<TiptapRenderer content={question.content} />
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					<Badge variant={QUESTION_TYPE_BADGE[question.type]}>{QUESTION_TYPE_LABELS[question.type]}</Badge>
					{question.tags?.slice(0, 3).map((tag) => (
						<Badge key={tag} variant="secondary">
							{tag}
						</Badge>
					))}
					{question.type === "multiple_choice" && question.choices.length > 0 && (
						<span className="text-muted-foreground text-xs">{question.choices.length} pilihan</span>
					)}
				</div>
			</div>

			<AdminDeleteConfirm
				trigger={
					<Button
						isPending={removeMutation.isPending}
						variant="ghost-destructive"
						size="icon-xs"
						aria-label={`Hapus soal ${question.questionId} dari paket`}
						className="relative z-10 shrink-0"
						disabled={removeMutation.isPending}
					>
						<Trash className="size-4" />
					</Button>
				}
				title={`Lepas soal #${question.questionId}?`}
				description="Soal ini akan dilepas dari konten. Soal di bank soal tetap tersimpan."
				onConfirm={async () => {
					await removeMutation.mutateAsync({ id: contentId, questionId: question.questionId });
				}}
			/>
		</div>
	);
}

export function LinkedQuestionsList({ contentId, questions, onOpen }: LinkedQuestionsListProps) {
	const queryClient = useQueryClient();
	const [items, setItems] = useState(questions);
	const [syncedQuestions, setSyncedQuestions] = useState(questions);

	if (questions !== syncedQuestions) {
		setSyncedQuestions(questions);
		setItems(questions);
	}

	const invalidatePracticeQuestions = () => {
		void queryClient.invalidateQueries({
			queryKey: orpc.admin.content.listPracticeQuestions.queryKey({ input: { id: contentId } }),
		});
		void queryClient.invalidateQueries({
			queryKey: orpc.subject.key(),
		});
	};

	const reorderMutation = useMutation(
		orpc.admin.content.setPracticeQuestions.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: invalidatePracticeQuestions,
			onError: (err) => {
				toast.error(`Gagal menyimpan urutan: ${getErrorMessage(err)}`);
				setItems(questions);
			},
		}),
	);

	const handleReorder = (newItems: LinkedQuestion[]) => {
		setItems(newItems);
		reorderMutation.mutate({ id: contentId, questionIds: newItems.map((item) => item.questionId) });
	};

	const handleRemoveSuccess = () => {
		invalidatePracticeQuestions();
	};

	if (items.length === 0) {
		return null;
	}

	return (
		<div className="space-y-2">
			<Typography variant="caption">Seret pegangan, atau tekan Spasi lalu panah, untuk mengubah urutan soal</Typography>
			<SortableList
				items={items}
				getKey={(question) => question.questionId.toString()}
				getLabel={(question) => `soal ${question.questionId}`}
				onReorder={handleReorder}
			>
				{(question) => (
					<LinkedQuestionItem
						question={question}
						contentId={contentId}
						onOpen={onOpen}
						onRemoveSuccess={handleRemoveSuccess}
					/>
				)}
			</SortableList>
		</div>
	);
}
