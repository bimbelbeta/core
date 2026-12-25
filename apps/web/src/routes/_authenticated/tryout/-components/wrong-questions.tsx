import { CheckCircleIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { TryoutLevel } from "../-utils/scores";
import { QuestionReviewItem } from "./question-review-item";

const ALL_SUBTESTS = "all";

const initialPageParam = (): string | undefined => undefined;

export function WrongQuestions({ level }: { level: TryoutLevel }) {
	const unit = level === "tka" ? "mapel" : "subtest";
	const [subtest, setSubtest] = useState(ALL_SUBTESTS);
	const wrongQuestions = useInfiniteQuery({
		...orpc.tryout.wrongQuestions.infiniteOptions({
			input: (pageParam) => ({
				level,
				subtest: subtest === ALL_SUBTESTS ? undefined : subtest,
				limit: 10,
				after: pageParam,
			}),
			initialPageParam: initialPageParam(),
			getNextPageParam: (lastPage) =>
				lastPage.pageInfo.hasNextPage ? (lastPage.pageInfo.endCursor ?? undefined) : undefined,
		}),
		placeholderData: (previousData) => previousData,
	});

	const subtests = wrongQuestions.data?.pages[0]?.subtests ?? [];
	const questions = wrongQuestions.data?.pages.flatMap((page) => page.items) ?? [];
	const totalCount = subtests.reduce((sum, { wrongCount }) => sum + wrongCount, 0);
	const options = [
		{ value: ALL_SUBTESTS, label: `Semua ${unit} (${formatCount(totalCount)})` },
		...subtests.map(({ name, wrongCount }) => ({ value: name, label: `${name} (${formatCount(wrongCount)})` })),
	];

	return (
		<Card variant="section">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-1">
					<Typography variant="subtitle3" as="h1">
						Soal salah
					</Typography>
					{questions.length > 0 && (
						<Typography variant="caption">
							Soal hilang dari daftar ini setelah kamu menjawabnya benar saat mengerjakan ulang tryout.
						</Typography>
					)}
				</div>
				{subtests.length > 0 && (
					<Select value={subtest} onValueChange={setSubtest}>
						<SelectTrigger className="w-full sm:w-80 sm:shrink-0" aria-label={`Filter ${unit}`}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{options.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>
			{wrongQuestions.isPending ? (
				<ol className="flex flex-col gap-5" aria-hidden>
					{Array.from({ length: 4 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="flex min-h-20.25 w-full items-center gap-4.5 rounded-lg border border-neutral-200 px-4 py-2"
						>
							<span className="text-neutral-1000 flex h-10 w-10.25 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-white text-xl font-bold tabular-nums">
								{i + 1}
							</span>
							<div className="flex min-w-0 flex-1 flex-col gap-2">
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-2/3" />
							</div>
						</li>
					))}
				</ol>
			) : wrongQuestions.isLoadingError ? (
				<ErrorState title="Soal salah gagal dimuat" error={wrongQuestions.error} onRetry={wrongQuestions.refetch} />
			) : questions.length === 0 ? (
				<EmptyState
					icon={<CheckCircleIcon size={80} className="text-secondary-700" />}
					title="Tidak ada soal salah"
					desc="Soal yang salah atau tidak kamu jawab di tryout muncul di sini."
				/>
			) : (
				<>
					<ol className="flex flex-col gap-5">
						{questions.map((question, index) => (
							<li key={question.id} className="flex flex-col gap-1.5">
								<Typography variant="caption">
									<Link
										to="/tryout/results/$attemptId"
										params={{ attemptId: question.attemptId.toString() }}
										className="underline-offset-4 hover:underline"
									>
										{question.tryoutTitle}
									</Link>{" "}
									· {question.subtestName}
								</Typography>
								<QuestionReviewItem number={index + 1} question={question} showVerdict={false} />
							</li>
						))}
					</ol>
					{wrongQuestions.hasNextPage && (
						<Button
							variant="outline"
							className="self-center"
							isPending={wrongQuestions.isFetchingNextPage}
							onClick={() => wrongQuestions.fetchNextPage()}
						>
							Muat lebih banyak
						</Button>
					)}
				</>
			)}
		</Card>
	);
}
