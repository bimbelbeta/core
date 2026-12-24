import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminBackLink } from "@/components/admin/admin-page";
import { AdminTableRoot } from "@/components/admin/admin-table";
import { AdminQuestionPickerDialog } from "@/components/admin/question-picker-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { ScoringMapEditor } from "../../-components/scoring-map-editor";
import { SubtestQuestionsTable } from "../../-components/subtest-questions-table";

interface SubtestDetailPanelProps {
	tryoutId: number;
	subtest: {
		id: number;
		name: string;
		duration: number;
		questionOrder: string;
		questionCount: number;
	};
	onUpdate: () => void;
}

export function SubtestDetailPanel({ tryoutId, subtest, onUpdate }: SubtestDetailPanelProps) {
	const subtestId = subtest.id;
	const [isAttachOpen, setIsAttachOpen] = useState(false);

	const questionsQuery = useQuery(
		orpc.admin.tryout.questionsBulk.list.queryOptions({
			input: { subtestId },
		}),
	);

	const subtestQuery = useQuery(
		orpc.admin.tryout.subtest.find.queryOptions({
			input: { id: subtestId },
		}),
	);

	const attachMutation = useMutation(
		orpc.admin.tryout.questionsBulk.bulkAddQuestionsToSubtest.mutationOptions({
			onSuccess: (result) => {
				toast.success(`${result.addedCount} soal ditambahkan ke subtest`);
				void questionsQuery.refetch();
				onUpdate();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const removeMutation = useMutation(
		orpc.admin.tryout.questionsBulk.removeQuestionFromSubtest.mutationOptions({
			onSuccess: () => {
				toast.success("Soal dilepas dari subtest");
				void questionsQuery.refetch();
				onUpdate();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const questions = questionsQuery.data?.questions ?? [];
	const subtestData = subtestQuery.data;
	const detail = subtestData ?? subtest;
	const isPending = questionsQuery.isPending || subtestQuery.isPending;

	const failedQuery = [questionsQuery, subtestQuery].find((query) => query.isLoadingError);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-3">
				<div className="flex min-w-0 flex-col gap-1">
					<AdminBackLink
						to="/admin/tryouts/$tryoutId"
						params={{ tryoutId: tryoutId.toString() }}
						search={{ tab: "subtests" }}
					>
						Kembali ke subtest
					</AdminBackLink>
					<Typography truncate variant="subtitle2">
						{detail.name}
					</Typography>
					<Typography variant="body" tone="muted" tabularNums>
						{questionsQuery.data?.questions.length ?? subtest.questionCount} soal
						{detail.duration ? ` · ${detail.duration} menit` : ""}
						{detail.questionOrder === "random" ? " · soal acak" : " · soal berurutan"}
					</Typography>
				</div>
				<div className="ml-auto flex flex-wrap items-center gap-1">
					<Button variant="outline" size="xs" onClick={() => setIsAttachOpen(true)}>
						Tambah soal
					</Button>
					<Button
						size="xs"
						render={
							<Link
								to="/admin/tryouts/$tryoutId/subtests/$subtestId/questions/new"
								params={{ tryoutId: tryoutId.toString(), subtestId: subtestId.toString() }}
							/>
						}
					>
						Buat soal
					</Button>
				</div>
			</div>

			{failedQuery ? (
				<AdminTableRoot>
					<ErrorState
						title="Soal subtest gagal dimuat"
						error={failedQuery.error}
						onRetry={() => {
							for (const query of [questionsQuery, subtestQuery]) {
								if (query.isLoadingError) void query.refetch();
							}
						}}
					/>
				</AdminTableRoot>
			) : (
				<Tabs orientation="vertical" defaultValue="soal" className="w-full sm:flex-row">
					<TabsList>
						<TabsTrigger value="soal">Soal</TabsTrigger>
						<TabsTrigger value="skoring">Skoring</TabsTrigger>
					</TabsList>
					<TabsContent value="soal">
						<SubtestQuestionsTable
							questions={questions}
							tryoutId={tryoutId}
							subtestId={subtestId}
							isPending={isPending}
							isRemoving={removeMutation.isPending}
							onRemove={(questionId) => removeMutation.mutate({ subtestId, questionId })}
						/>
					</TabsContent>
					<TabsContent value="skoring">
						{!isPending && (
							<ScoringMapEditor
								subtestId={subtestId}
								questionCount={questions.length}
								initialScoringMap={subtestData?.scoringMap}
								onSaveSuccess={() => subtestQuery.refetch()}
							/>
						)}
					</TabsContent>
				</Tabs>
			)}

			<AdminQuestionPickerDialog
				open={isAttachOpen}
				onOpenChange={setIsAttachOpen}
				title="Tambah soal"
				attachedIds={questions.map((item) => item.question.id)}
				isAttaching={attachMutation.isPending}
				onAttach={async (questionId) => {
					await attachMutation.mutateAsync({ subtestId, questionIds: [questionId] });
				}}
				attachedLabel={(questionId) => `Soal #${questionId} sudah ada di subtest`}
			/>
		</div>
	);
}
