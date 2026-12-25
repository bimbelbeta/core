import { createFileRoute, notFound } from "@tanstack/react-router";
import { PracticeQuestion } from "@/components/classes/practice-question";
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

	const questions = content.data.practiceQuestions?.questions ?? [];

	return (
		<div className="space-y-4">
			<Typography variant="subtitle1" weight="bold" as="h2">
				{content.data.title}
			</Typography>

			<hr className="border-neutral-300" />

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
											<li key={answer.id}>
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
				<EmptyState
					title="Belum ada latihan soal"
					desc="Latihan soal untuk materi ini akan muncul di sini setelah tersedia."
				/>
			)}
		</div>
	);
}
