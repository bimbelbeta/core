import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AdminBackLink } from "@/components/admin/admin-page";
import { AdminTableRoot } from "@/components/admin/admin-table";
import { AdminQuestionList } from "@/components/admin/question-list";
import { AdminQuestionPickerDialog } from "@/components/admin/question-picker-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { ScoringMapEditor } from "../../-components/scoring-map-editor";
import { getRecalculationNote } from "../../-utils/recalculation-note";
import { SubtestQuestionDialog } from "./subtest-question-dialog";

interface SubtestDetailPanelProps {
	tryoutId: number;
	subtest: Pick<
		BodyOutputs["admin"]["tryout"]["find"]["subtests"][number],
		"id" | "name" | "duration" | "questionOrder" | "questionCount"
	>;
	onUpdate: () => void;
}

export function SubtestDetailPanel({ tryoutId, subtest, onUpdate }: SubtestDetailPanelProps) {
	const subtestId = subtest.id;
	const queryClient = useQueryClient();
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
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

	const { data: tryoutData } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const recalculationNote = getRecalculationNote(tryoutData?.tryout.status);

	const attachMutation = useMutation(
		orpc.admin.tryout.questionsBulk.bulkAddQuestionsToSubtest.mutationOptions({
			scope: { id: `attach-subtest-questions-${subtestId}` },
			onSuccess: () => {
				void questionsQuery.refetch();
				onUpdate();
			},
		}),
	);

	const removeMutation = useMutation(
		orpc.admin.tryout.questionsBulk.removeQuestionFromSubtest.mutationOptions({
			onSuccess: async () => {
				onUpdate();
				await questionsQuery.refetch();
			},
		}),
	);

	const bulkRemoveMutation = useMutation(
		orpc.admin.tryout.questionsBulk.bulkRemoveQuestionsFromSubtest.mutationOptions({
			onSuccess: async () => {
				onUpdate();
				await questionsQuery.refetch();
			},
		}),
	);

	const reorderMutation = useMutation(
		orpc.admin.tryout.questionsBulk.reorder.mutationOptions({
			meta: saveStatusMeta,
			scope: { id: `reorder-subtest-questions-${subtestId}` },
			onMutate: ({ questionIds }) => {
				queryClient.setQueryData(
					orpc.admin.tryout.questionsBulk.list.queryKey({ input: { subtestId } }),
					(current) =>
						current && {
							questions: questionIds.flatMap((id) => current.questions.find((item) => item.id === id) ?? []),
						},
				);
			},
			onError: () => questionsQuery.refetch(),
		}),
	);

	const orderMutation = useMutation(
		orpc.admin.tryout.subtest.update.mutationOptions({
			meta: saveStatusMeta,
			onSuccess: async () => {
				onUpdate();
				await subtestQuery.refetch();
			},
		}),
	);

	const questions = questionsQuery.data?.questions ?? [];
	const subtestData = subtestQuery.data;
	const detail = subtestData ?? subtest;
	const questionOrder = (orderMutation.isPending && orderMutation.variables.questionOrder) || detail.questionOrder;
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
					<Typography truncate variant="section">
						{detail.name}
					</Typography>
					<Typography variant="body" tone="muted" tabularNums>
						{formatCount(questionsQuery.data?.questions.length ?? subtest.questionCount)} soal
						{detail.duration ? ` · ${formatCount(detail.duration)} menit` : ""}
					</Typography>
				</div>
				<div className="ml-auto grid grid-cols-2 items-center gap-2 max-sm:w-full sm:flex sm:gap-1">
					<Select
						value={questionOrder}
						onValueChange={(value) =>
							orderMutation.mutate({ id: subtestId, questionOrder: value === "random" ? "random" : "sequential" })
						}
						disabled={isPending || orderMutation.isPending}
					>
						<SelectTrigger size="sm" aria-label="Urutan soal" className="max-sm:col-span-2 max-sm:w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="sequential">Soal berurutan</SelectItem>
							<SelectItem value="random">Soal acak</SelectItem>
						</SelectContent>
					</Select>
					<Button variant="outline" size="xs" onClick={() => setIsAttachOpen(true)}>
						Tambah soal
					</Button>
					<Button
						size="xs"
						render={
							<Link
								to="/admin/tryouts/$tryoutId"
								params={{ tryoutId: tryoutId.toString() }}
								search={{ tab: "subtests", subtest: subtestId, question: "new" }}
								resetScroll={false}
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
						<AdminQuestionList
							questions={questions.map((item) => item.question)}
							owner="subtest"
							isPending={isPending}
							isRandom={questionOrder === "random"}
							removalNote={recalculationNote}
							renderTitle={(questionId, preview) => (
								<Link
									to="/admin/questions/$questionId"
									params={{ questionId: questionId.toString() }}
									search={{ tryoutId, subtestId }}
									onClick={(event) =>
										openInDialog(
											event,
											() =>
												void navigate({
													search: { tab: "subtests", subtest: subtestId, question: questionId },
													resetScroll: false,
												}),
										)
									}
									className="line-clamp-2 hover:underline"
								>
									{preview}
								</Link>
							)}
							onRemove={async (questionId) => {
								await removeMutation.mutateAsync({ subtestId, questionId });
							}}
							onBulkRemove={async (questionIds) => {
								await bulkRemoveMutation.mutateAsync({ subtestId, questionIds });
							}}
							onReorder={(questionIds) => reorderMutation.mutate({ subtestId, questionIds })}
						/>
					</TabsContent>
					<TabsContent value="skoring" keepMounted>
						{!isPending && (
							<ScoringMapEditor
								subtestId={subtestId}
								questionCount={questions.length}
								initialScoringMap={subtestData?.scoringMap}
								onSaveSuccess={async () => {
									await subtestQuery.refetch();
								}}
							/>
						)}
					</TabsContent>
				</Tabs>
			)}

			<SubtestQuestionDialog tryoutId={tryoutId} subtestId={subtestId} />

			<AdminQuestionPickerDialog
				open={isAttachOpen}
				onOpenChange={setIsAttachOpen}
				title="Tambah soal"
				description={recalculationNote}
				attachedIds={questions.map((item) => item.question.id)}
				onAttach={async (questionId) => {
					await attachMutation.mutateAsync({ subtestId, questionIds: [questionId] });
				}}
				attachedLabel={(questionId) => `Soal #${questionId} sudah ada di subtest`}
			/>
		</div>
	);
}
