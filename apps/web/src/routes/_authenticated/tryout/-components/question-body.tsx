import { QuestionExamView } from "@/components/shared/question-exam-view";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { AnswerPanel } from "./answer-panel";
import { QuestionPanel } from "./question-panel";

export function QuestionBody() {
	const { currentQuestion } = useExamQuestions();
	const isComplexQuestion = currentQuestion?.type === "multiple_choice_complex";

	return (
		<QuestionExamView isComplexQuestion={isComplexQuestion}>
			<QuestionPanel />
			<AnswerPanel />
		</QuestionExamView>
	);
}
