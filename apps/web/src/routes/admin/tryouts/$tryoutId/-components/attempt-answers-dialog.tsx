import { skipToken, useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearchDialog } from "@/hooks/use-search-dialog";
import { orpc } from "@/lib/orpc";
import { QuestionReviewItem } from "@/routes/_authenticated/tryout/-components/question-review-item";

export function AttemptAnswersDialog() {
	const { tryoutId } = useParams({ from: "/admin/tryouts/$tryoutId/" });
	const { attempt: openId } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
	const { shownValue: attemptId, close } = useSearchDialog(openId, (ignoreBlocker) =>
		navigate({
			search: (previous) => ({ ...previous, attempt: undefined }),
			replace: true,
			resetScroll: false,
			ignoreBlocker,
		}),
	);
	const { data } = useQuery(
		orpc.admin.tryout.attempts.find.queryOptions({
			input: attemptId === undefined ? skipToken : { id: Number(tryoutId), attemptId },
		}),
	);

	return (
		<Dialog open={openId !== undefined} onOpenChange={(open) => !open && close()}>
			<DialogContent className="sm:max-w-5xl">
				<DialogHeader>
					<DialogTitle className="wrap-anywhere">{data ? `Jawaban ${data.user.name}` : "Jawaban peserta"}</DialogTitle>
					<DialogDescription className="wrap-anywhere">
						{data ? `${data.user.email} · Percobaan ${data.attemptNumber}` : "\u00a0"}
					</DialogDescription>
				</DialogHeader>
				{attemptId !== undefined && (
					<DialogBody>
						<AttemptAnswers key={attemptId} tryoutId={Number(tryoutId)} attemptId={attemptId} />
					</DialogBody>
				)}
			</DialogContent>
		</Dialog>
	);
}

function AttemptAnswers({ tryoutId, attemptId }: { tryoutId: number; attemptId: number }) {
	const [selectedId, setSelectedId] = useState<number>();
	const attempt = useQuery(orpc.admin.tryout.attempts.find.queryOptions({ input: { id: tryoutId, attemptId } }));
	const subtests = attempt.data?.finishedSubtests ?? [];
	const subtestId = selectedId ?? subtests[0]?.id;
	const review = useQuery(
		orpc.admin.tryout.attempts.review.queryOptions({
			input: subtestId === undefined ? skipToken : { id: tryoutId, attemptId, subtestId },
		}),
	);

	if (attempt.isLoadingError) {
		return <ErrorState title="Percobaan gagal dimuat" error={attempt.error} onRetry={attempt.refetch} />;
	}
	if (attempt.data && subtests.length === 0) {
		return (
			<EmptyState
				title="Belum ada subtest yang selesai"
				desc="Jawaban muncul di sini setelah peserta menyelesaikan subtest."
			/>
		);
	}

	return (
		<>
			{subtestId === undefined ? (
				<Skeleton className="h-9 w-full shrink-0 sm:w-80" />
			) : (
				<Select value={subtestId.toString()} onValueChange={(value) => setSelectedId(Number(value))}>
					<SelectTrigger className="w-full shrink-0 sm:w-80" aria-label="Pilih subtest">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{subtests.map(({ id, name, correctCount, questionCount }) => (
							<SelectItem key={id} value={id.toString()}>
								<span className="truncate">{name}</span>{" "}
								<span className="tabular-nums">
									({correctCount}/{questionCount} benar)
								</span>
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			)}
			{review.isLoadingError ? (
				<ErrorState title="Jawaban gagal dimuat" error={review.error} onRetry={review.refetch} />
			) : (
				<ol className="flex flex-col gap-3" aria-busy={review.isPending}>
					{review.data
						? review.data.questions.map((question, index) => (
								<li key={question.id}>
									<QuestionReviewItem number={index + 1} question={question} answerLabel="Jawaban peserta" />
								</li>
							))
						: Array.from({ length: 5 }).map((_, i) => (
								// eslint-disable-next-line react/no-array-index-key -- skeleton items
								<li key={i.toString()} className="flex h-31.5 items-center gap-4 rounded-lg border px-4">
									<Skeleton className="size-10 shrink-0" />
									<div className="flex min-w-0 flex-1 flex-col gap-2">
										<Skeleton className="h-4 w-full" />
										<Skeleton className="h-4 w-2/3" />
									</div>
								</li>
							))}
				</ol>
			)}
		</>
	);
}
