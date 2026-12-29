import { createFileRoute, notFound } from "@tanstack/react-router";
import { PracticeQuestion } from "@/components/classes/practice-question";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useContentWithProgress } from "@/hooks/use-content-progress";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/_authenticated/classes/$subjectId/$contentId/latihan-soal")({
	component: RouteComponent,
});

function RouteComponent() {
	const { contentId: rawContentId } = Route.useParams();
	const contentId = parseRouteParamToNumber(rawContentId);
	const content = useContentWithProgress(contentId, "practiceQuestions");

	if (content.isPending) {
		return (
			<div className="space-y-4" aria-busy>
				<div className="flex h-7.5 items-center">
					<Skeleton className="h-6 w-72 max-w-full" />
				</div>
				<hr />
				{Array.from({ length: 3 }).map((_, i) => (
					// eslint-disable-next-line react/no-array-index-key -- skeleton items
					<div key={i.toString()} className="flex flex-col rounded-lg border p-4">
						<div className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-20" />
						</div>
						<div className="mt-4 space-y-2">
							<div className="flex h-5 items-center">
								<Skeleton className="h-4 w-full" />
							</div>
							<div className="flex h-5 items-center">
								<Skeleton className="h-4 w-3/4" />
							</div>
						</div>
						<Skeleton className="mt-4 h-9 w-36" />
					</div>
				))}
			</div>
		);
	}

	if (content.isLoadingError) {
		return <ErrorState title="Latihan soal gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const questions = content.data.practiceQuestions?.questions ?? [];

	return (
		<div className="space-y-4">
			<Typography variant="page" as="h1">
				{content.data.title}
			</Typography>

			<hr />

			{questions.length > 0 ? (
				questions.map((practiceQuestion, index) => (
					<PracticeQuestion
						key={practiceQuestion.questionId}
						questionNumber={index + 1}
						totalQuestions={questions.length}
						question={
							<>
								<TiptapRenderer className="mt-4" content={practiceQuestion.question} />
								{practiceQuestion.answers && practiceQuestion.answers.length > 0 && (
									<ul className="mt-3 space-y-2">
										{practiceQuestion.answers.map((answer) => (
											<li key={answer.id} className="wrap-break-word">
												{answer.code}. {answer.content}
											</li>
										))}
									</ul>
								)}
							</>
						}
						answer={
							<div className="space-y-3">
								{practiceQuestion.answers
									?.filter((answer) => answer.isCorrect)
									.map((answer) => (
										<Typography key={answer.id} tone="success" weight="medium">
											{answer.code}. {answer.content}
										</Typography>
									))}
								{(!practiceQuestion.answers || practiceQuestion.answers.length === 0) &&
									practiceQuestion.type === "essay" &&
									practiceQuestion.essayCorrectAnswer && (
										<Typography tone="success" weight="medium">
											{practiceQuestion.essayCorrectAnswer}
										</Typography>
									)}
								{Boolean(practiceQuestion.discussion) && (
									<div className="mt-3 border-t pt-3">
										<Typography weight="medium" variant="body" as="p" className="mb-1">
											Pembahasan:
										</Typography>
										<TiptapRenderer content={practiceQuestion.discussion} />
									</div>
								)}
							</div>
						}
					/>
				))
			) : (
				<EmptyState
					title="Belum ada latihan soal"
					desc="Latihan soal untuk materi ini akan muncul di sini setelah tersedia."
				/>
			)}
		</div>
	);
}
