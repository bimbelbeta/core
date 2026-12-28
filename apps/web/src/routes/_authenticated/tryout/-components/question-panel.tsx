import { QuestionPanelView } from "@/components/shared/question-exam-view";
import { ImageViewerStatusContext } from "@/components/tiptap/image-viewer-status";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { SubtestCountdownBadge } from "./question-header";

const REMAINING_TIME = <SubtestCountdownBadge compact />;

export function QuestionPanel() {
	const { currentQuestion } = useExamQuestions();

	return (
		<ImageViewerStatusContext value={REMAINING_TIME}>
			<QuestionPanelView
				questionKey={currentQuestion?.id}
				content={currentQuestion?.content}
				isComplexQuestion={currentQuestion?.type === "multiple_choice_complex"}
				isLoading={!currentQuestion}
			/>
		</ImageViewerStatusContext>
	);
}
