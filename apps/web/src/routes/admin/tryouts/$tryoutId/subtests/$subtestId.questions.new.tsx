import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { QuestionForm } from "@/routes/admin/questions/-components/question-form";
import { getRecalculationNote } from "../../-utils/recalculation-note";

export const Route = createFileRoute("/admin/tryouts/$tryoutId/subtests/$subtestId/questions/new")({
	staticData: {
		breadcrumb: "Buat soal",
		breadcrumbParents: [{ label: "Tryout", to: "/admin/tryouts" }],
		breadcrumbParent: { label: "Detail tryout", to: "/admin/tryouts/$tryoutId" },
	},
	component: CreateQuestionPage,
});

function CreateQuestionPage() {
	const { tryoutId, subtestId: rawSubtestId } = Route.useParams();
	const subtestId = parseRouteParamToNumber(rawSubtestId);
	const navigate = useNavigate();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(tryoutId) } }));
	const goBack = () =>
		navigate({
			to: "/admin/tryouts/$tryoutId",
			params: { tryoutId },
			ignoreBlocker: true,
			search: { tab: "subtests", subtest: subtestId },
		});

	return (
		<QuestionForm
			subtestId={subtestId}
			subtestNote={getRecalculationNote(data?.tryout.status)}
			onSuccess={goBack}
			onCancel={goBack}
		/>
	);
}
