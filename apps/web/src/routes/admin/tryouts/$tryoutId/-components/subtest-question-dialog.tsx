import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { QuestionDialog } from "@/routes/admin/questions/-components/question-dialog";
import { getRecalculationNote } from "../../-utils/recalculation-note";

export function SubtestQuestionDialog({ tryoutId, subtestId }: { tryoutId: number; subtestId: number }) {
	const { question } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
	const { data } = useQuery(orpc.admin.tryout.questionsBulk.list.queryOptions({ input: { subtestId } }));
	const { data: tryoutData } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));

	return (
		<QuestionDialog
			questionIds={data?.questions.map((item) => item.id) ?? []}
			openId={question}
			showQuestion={(questionId, ignoreBlocker) =>
				navigate({
					search: { tab: "subtests", subtest: subtestId, question: questionId },
					replace: true,
					resetScroll: false,
					ignoreBlocker,
				})
			}
			subtest={{ tryoutId, subtestId }}
			subtestNote={getRecalculationNote(tryoutData?.tryout.status)}
		/>
	);
}
