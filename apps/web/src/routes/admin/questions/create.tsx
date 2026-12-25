import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { QuestionForm } from "./-components/question-form";

export const Route = createFileRoute("/admin/questions/create")({
	staticData: { breadcrumb: "Buat soal", breadcrumbParent: { label: "Bank soal", to: "/admin/questions" } },
	component: CreateQuestionPage,
});

function CreateQuestionPage() {
	const navigate = useNavigate();
	const goToQuestions = () => navigate({ to: "/admin/questions", ignoreBlocker: true });

	return <QuestionForm onSuccess={goToQuestions} onCancel={goToQuestions} />;
}
