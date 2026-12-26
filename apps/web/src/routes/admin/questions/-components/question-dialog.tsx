import { CaretLeftIcon, CaretRightIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useSearchDialog } from "@/hooks/use-search-dialog";
import { orpc } from "@/lib/orpc";
import { QuestionDetail } from "./question-detail";
import { QuestionForm } from "./question-form";

interface QuestionDialogProps {
	questionIds: number[];
	/** Lives in the URL, so the form's unsaved-changes guard also covers closing and switching. `new` is the create form. */
	openId: number | "new" | undefined;
	showQuestion: (questionId: number | undefined, ignoreBlocker?: boolean) => Promise<void>;
	/** The subtest that new questions join, and that the question page links back to. */
	subtest?: { tryoutId: number; subtestId: number };
	/** What else adding a question to the subtest changes. */
	subtestNote?: string;
}

export function QuestionDialog({ questionIds, openId, showQuestion, subtest, subtestNote }: QuestionDialogProps) {
	const { shownValue: shownId, close } = useSearchDialog(openId, (ignoreBlocker) =>
		showQuestion(undefined, ignoreBlocker),
	);
	const isCreating = shownId === "new";
	const index = shownId === undefined || isCreating ? -1 : questionIds.indexOf(shownId);
	const previousId = questionIds[index - 1];
	const nextId = index === -1 ? undefined : questionIds[index + 1];
	useQuery(orpc.admin.tryout.questions.find.queryOptions({ input: nextId === undefined ? skipToken : { id: nextId } }));

	return (
		<Dialog open={openId !== undefined && (isCreating || index !== -1)} onOpenChange={(open) => !open && close()}>
			<DialogContent size="full" className="sm:max-w-5xl">
				<DialogHeader>
					<div className="flex items-center justify-between gap-3 tabular-nums">
						<DialogTitle>{isCreating ? "Buat soal" : `Soal ${index + 1} dari ${questionIds.length}`}</DialogTitle>
						{!isCreating && (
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
						)}
					</div>
					{isCreating && subtestNote && <DialogDescription>{subtestNote}</DialogDescription>}
				</DialogHeader>
				{isCreating ? (
					<QuestionForm
						inDialog
						subtestId={subtest?.subtestId}
						onSuccess={() => close(true)}
						onCancel={() => close(true)}
					/>
				) : (
					shownId !== undefined && <QuestionPanel key={shownId} questionId={shownId} subtest={subtest} />
				)}
			</DialogContent>
		</Dialog>
	);
}

function QuestionPanel({ questionId, subtest }: { questionId: number; subtest: QuestionDialogProps["subtest"] }) {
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
				<Button
					variant="outline"
					size="xs"
					render={
						<Link to="/admin/questions/$questionId" params={{ questionId: questionId.toString() }} search={subtest} />
					}
				>
					Buka soal
				</Button>
				<Button size="xs" disabled={!data} onClick={() => setIsEditing(true)}>
					<PencilSimpleIcon className="size-4" />
					Edit soal
				</Button>
			</DialogFooter>
		</>
	);
}
