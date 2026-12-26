import { CheckCircleIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import type { TryoutLevel } from "../-utils/scores";
import { QuestionReviewItem } from "./question-review-item";

const ALL_SUBTESTS = "all";

const initialPageParam = (): string | undefined => undefined;

type WrongQuestion = BodyOutputs["tryout"]["wrongQuestions"]["items"][number];

function groupBySubtest(questions: WrongQuestion[]) {
	const groups: (Pick<WrongQuestion, "attemptId" | "tryoutTitle" | "subtestName"> & {
		items: { question: WrongQuestion; number: number }[];
	})[] = [];
	for (const [index, question] of questions.entries()) {
		const { attemptId, tryoutTitle, subtestName } = question;
		const item = { question, number: index + 1 };
		const current = groups.at(-1);
		if (current?.attemptId === attemptId && current.subtestName === subtestName) current.items.push(item);
		else groups.push({ attemptId, tryoutTitle, subtestName, items: [item] });
	}
	return groups;
}

function QuestionSkeleton({ number }: { number: number }) {
	return (
		<li className="flex min-h-20.25 w-full items-center gap-4.5 rounded-lg border border-neutral-200 px-4 py-2">
			<span className="text-neutral-1000 flex h-10 w-10.25 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-white text-xl font-bold tabular-nums">
				{number}
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-2">
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-2/3" />
			</div>
		</li>
	);
}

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

	const loadMoreRef = (element: HTMLDivElement | null) => {
		if (!element) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) void wrongQuestions.fetchNextPage();
			},
			{ rootMargin: "400px" },
		);
		observer.observe(element);
		return () => observer.disconnect();
	};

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
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						<QuestionSkeleton key={i.toString()} number={i + 1} />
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
					{groupBySubtest(questions).map((group) => (
						<section key={`${group.attemptId}-${group.subtestName}`} className="flex flex-col gap-3">
							<Typography variant="body" weight="medium" as="h2">
								<Link
									to="/tryout/results/$attemptId"
									params={{ attemptId: group.attemptId.toString() }}
									className="underline-offset-4 hover:underline"
								>
									{group.tryoutTitle}
								</Link>{" "}
								· {group.subtestName}
							</Typography>
							<ol className="flex flex-col gap-3">
								{group.items.map(({ question, number }) => (
									<li key={question.id}>
										<QuestionReviewItem number={number} question={question} showVerdict={false} />
									</li>
								))}
							</ol>
						</section>
					))}
					{wrongQuestions.isFetchingNextPage ? (
						<ol className="flex flex-col gap-3" aria-hidden>
							{Array.from({ length: 2 }).map((_, i) => (
								// eslint-disable-next-line react/no-array-index-key -- skeleton items
								<QuestionSkeleton key={i.toString()} number={questions.length + i + 1} />
							))}
						</ol>
					) : wrongQuestions.isFetchNextPageError ? (
						<ErrorState
							title="Soal berikutnya gagal dimuat"
							error={wrongQuestions.error}
							onRetry={() => wrongQuestions.fetchNextPage()}
						/>
					) : (
						wrongQuestions.hasNextPage && !wrongQuestions.isFetching && <div ref={loadMoreRef} />
					)}
				</>
			)}
		</Card>
	);
}
