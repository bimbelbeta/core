import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AdminBackLink, AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseOptionalNumber } from "@/lib/search-params";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { QuestionDetail } from "./-components/question-detail";
import { QuestionForm } from "./-components/question-form";

export const Route = createFileRoute("/admin/questions/$questionId")({
	staticData: {
		breadcrumb: "Detail soal",
		breadcrumbParent: { label: "Bank soal", to: "/admin/questions" },
	},
	validateSearch: (search: Record<string, unknown>): { tryoutId?: number; subtestId?: number } => ({
		tryoutId: parseOptionalNumber(search.tryoutId),
		subtestId: parseOptionalNumber(search.subtestId),
	}),
	remountDeps: ({ params }) => params,
	component: QuestionDetailPage,
});

function QuestionDetailPage() {
	const { questionId: rawQuestionId } = Route.useParams();
	const questionId = parseRouteParamToNumber(rawQuestionId);
	const { tryoutId, subtestId } = Route.useSearch();
	const [isEditing, setIsEditing] = useState(false);

	const { data, isPending, isLoadingError } = useQuery(
		orpc.admin.tryout.questions.find.queryOptions({
			input: { id: questionId },
		}),
	);

	if (!data && !isPending && !isLoadingError) throw notFound();

	if (data && isEditing) {
		return (
			<QuestionForm
				question={data.question}
				initialChoices={data.choices}
				onSuccess={() => setIsEditing(false)}
				onCancel={() => setIsEditing(false)}
			/>
		);
	}

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader
				actions={
					<Button size="xs" disabled={!data} onClick={() => setIsEditing(true)}>
						<PencilSimpleIcon />
						Edit soal
					</Button>
				}
			>
				{tryoutId && subtestId ? (
					<AdminBackLink
						to="/admin/tryouts/$tryoutId"
						params={{ tryoutId: tryoutId.toString() }}
						search={{ tab: "subtests", subtest: subtestId }}
					>
						Kembali ke subtest
					</AdminBackLink>
				) : (
					<AdminBackLink to="/admin/questions">Kembali ke bank soal</AdminBackLink>
				)}
				<Typography variant="page">Soal #{questionId}</Typography>
			</AdminPageHeader>

			<AdminPageContent className="gap-5">
				<QuestionDetail questionId={questionId} onEdit={() => setIsEditing(true)} />
			</AdminPageContent>
		</AdminPageRoot>
	);
}
