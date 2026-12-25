import { CaretLeftIcon, CaretRightIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { orpc } from "@/lib/orpc";
import { QuestionDetail } from "@/routes/admin/questions/-components/question-detail";
import { QuestionForm } from "@/routes/admin/questions/-components/question-form";

/** The open question lives in the URL, so the form's unsaved-changes guard also covers closing and switching. */
export function SubtestQuestionDialog({ subtestId }: { subtestId: number }) {
	const { question: openId } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
	const router = useRouter();
	const { data } = useQuery(orpc.admin.tryout.questionsBulk.list.queryOptions({ input: { subtestId } }));

	const isOpenedByLink = useRef(openId !== undefined);
	const [shownId, setShownId] = useState(openId);
	if (openId !== undefined && openId !== shownId) setShownId(openId);

	const questionIds = data?.questions.map((item) => item.id) ?? [];
	const index = shownId === undefined ? -1 : questionIds.indexOf(shownId);
	const previousId = questionIds[index - 1];
	const nextId = index === -1 ? undefined : questionIds[index + 1];
	useQuery(orpc.admin.tryout.questions.find.queryOptions({ input: nextId === undefined ? skipToken : { id: nextId } }));

	const showQuestion = (question: number | undefined) =>
		navigate({ search: { tab: "subtests", subtest: subtestId, question }, replace: true, resetScroll: false });

	const close = () => {
		if (!isOpenedByLink.current) {
			router.history.back();
			return;
		}
		void showQuestion(undefined).then(() => {
			isOpenedByLink.current = false;
		});
	};

	return (
		<Dialog open={openId !== undefined && index !== -1} onOpenChange={(open) => !open && close()}>
			<DialogContent size="full" aria-describedby={undefined} className="sm:max-w-5xl">
				<DialogHeader>
					<div className="flex items-center justify-between gap-3 tabular-nums">
						<DialogTitle>
							Soal {index + 1} dari {questionIds.length}
						</DialogTitle>
						<div className="-my-1.5 flex items-center gap-1">
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label="Soal sebelumnya"
								disabled={previousId === undefined}
								onClick={() => void showQuestion(previousId)}
							>
								<CaretLeftIcon />
							</Button>
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label="Soal berikutnya"
								disabled={nextId === undefined}
								onClick={() => void showQuestion(nextId)}
							>
								<CaretRightIcon />
							</Button>
						</div>
					</div>
				</DialogHeader>
				{shownId !== undefined && <QuestionPanel key={shownId} questionId={shownId} />}
			</DialogContent>
		</Dialog>
	);
}

function QuestionPanel({ questionId }: { questionId: number }) {
	const [isEditing, setIsEditing] = useState(false);
	const { data } = useQuery(orpc.admin.tryout.questions.find.queryOptions({ input: { id: questionId } }));

	if (data && isEditing) {
		return (
			<QuestionForm
				inDialog
				question={data.question}
				initialChoices={data.choices}
				onSuccess={() => setIsEditing(false)}
				onCancel={() => setIsEditing(false)}
			/>
		);
	}

	return (
		<>
			<DialogBody variant="plain">
				<QuestionDetail questionId={questionId} onEdit={() => setIsEditing(true)} />
			</DialogBody>
			<DialogFooter>
				<Button size="xs" disabled={!data} onClick={() => setIsEditing(true)}>
					<PencilSimpleIcon className="size-4" />
					Edit soal
				</Button>
			</DialogFooter>
		</>
	);
}
