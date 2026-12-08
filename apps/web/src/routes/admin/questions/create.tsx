import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { QuestionForm } from "./-components/question-form";

export const Route = createFileRoute("/admin/questions/create")({
	staticData: { breadcrumb: "Buat soal" },
	component: CreateQuestionPage,
});

function CreateQuestionPage() {
	const navigate = useNavigate();
	const goToQuestions = () => navigate({ to: "/admin/questions" });

	return <QuestionForm onSuccess={goToQuestions} onCancel={goToQuestions} />;
}
