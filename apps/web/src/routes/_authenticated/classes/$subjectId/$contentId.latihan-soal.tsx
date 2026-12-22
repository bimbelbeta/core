import { createFileRoute, notFound } from "@tanstack/react-router";
import { PracticeQuestion } from "@/components/classes/practice-question";
import { PracticeQuestionHeader } from "@/components/classes/practice-question-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import Loader from "@/components/shared/loader";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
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
		return <Loader />;
	}

	if (content.isLoadingError) {
		return <ErrorState title="Latihan soal gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	const practiceQuestions = content.data.practiceQuestions;
	if (!practiceQuestions) {
		return (
			<div className="space-y-4">
				<Typography variant="subtitle4" as="p" tone="accent">
					Latihan soal
				</Typography>

				<PracticeQuestionHeader content={content.data.title} />

				<hr />

				<EmptyState
					title="Belum ada latihan soal"
					desc="Latihan soal untuk materi ini akan muncul di sini setelah tersedia."
				/>
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<Typography variant="subtitle4" as="p" tone="accent">
				Latihan soal
			</Typography>

			<Typography variant="title" as="h2">
				{content.data.title}
			</Typography>

			<hr />

			{Array.isArray(practiceQuestions?.questions) && practiceQuestions.questions.length > 0 ? (
				practiceQuestions.questions.map((practiceQuestion, index) => (
					<PracticeQuestion
						key={practiceQuestion.questionId}
						questionNumber={index + 1}
						totalQuestions={practiceQuestions.questions.length}
						answerTitle={practiceQuestion.type === "essay" ? "Kunci Jawaban" : "Jawaban"}
						question={<TiptapRenderer className="mt-4" content={practiceQuestion.question} />}
						answer={
							<div className="space-y-3">
								{practiceQuestion.answers && practiceQuestion.answers.length > 0 && (
									<div className="space-y-2">
										{practiceQuestion.answers.map((answer) => (
											<Typography key={answer.id} tone={answer.isCorrect ? "success" : "muted"}>
												<span className={answer.isCorrect ? "font-semibold" : undefined}>
													{answer.code}. {answer.content}
													{answer.isCorrect && " ✓"}
												</span>
											</Typography>
										))}
									</div>
								)}
								{(!practiceQuestion.answers || practiceQuestion.answers.length === 0) &&
									practiceQuestion.type === "essay" &&
									practiceQuestion.essayCorrectAnswer && (
										<Typography>
											Kunci jawaban: <span className="font-semibold">{practiceQuestion.essayCorrectAnswer}</span>
										</Typography>
									)}
								{Boolean(practiceQuestion.discussion) && (
									<div className="mt-3 border-t border-neutral-200 pt-3">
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
				<Typography tone="muted">Belum ada latihan soal untuk materi ini.</Typography>
			)}
		</div>
	);
}
