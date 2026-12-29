import { ListIcon, XCircleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { isAnswered } from "../-utils/answers";

export function QuestionGridToggle({
	size,
	open,
	onOpenChange,
}: Pick<ComponentProps<typeof Button>, "size"> & {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}) {
	const [localOpen, setLocalOpen] = useState(false);
	const isControlled = open !== undefined && onOpenChange !== undefined;
	const isOpen = isControlled ? open : localOpen;
	const handleOpenChange = isControlled ? onOpenChange : setLocalOpen;
	const { questions } = useExamQuestions();

	if (questions.length === 0) return null;

	return (
		<Popover open={isOpen} onOpenChange={handleOpenChange}>
			<PopoverTrigger data-exam-grid-trigger={isControlled ? "" : undefined} render={<Button size={size} />}>
				<ListIcon className="size-5" />
				Daftar soal
			</PopoverTrigger>
			<PopoverContent align="end" data-exam-popover="" className="w-auto">
				<div className="flex items-center justify-between gap-4">
					<Typography variant="card">Daftar soal</Typography>
					<PopoverClose
						aria-label="Tutup daftar soal"
						className="-m-2 inline-flex size-10 items-center justify-center pointer-coarse:size-11"
					>
						<XCircleIcon className="size-6" />
					</PopoverClose>
				</div>
				<Separator className="my-3" />
				<div className="max-h-96 overflow-y-auto overscroll-contain">
					<QuestionGrid onSelect={() => handleOpenChange(false)} />
				</div>
			</PopoverContent>
		</Popover>
	);
}

function QuestionGrid({ onSelect }: { onSelect: () => void }) {
	const { questions, currentQuestionIndex } = useExamQuestions();
	const setCurrentQuestionId = useTryoutStore((state) => state.setCurrentQuestionId);

	return (
		<div className="grid grid-cols-5 gap-x-5 gap-y-4 px-2 pb-1">
			{questions.map((question, index) => {
				return (
					<button
						key={question.id}
						type="button"
						aria-current={index === currentQuestionIndex ? "step" : undefined}
						onClick={() => {
							setCurrentQuestionId(question.id);
							onSelect();
						}}
						className={cn(
							"text-neutral-1000 transition-press flex h-10 min-w-11 items-center justify-center rounded-md border tabular-nums duration-150 ease-(--ease-out) active:scale-95 pointer-coarse:h-11",
							question.userAnswer.isDoubtful
								? "border-yellow-200 bg-yellow-100"
								: isAnswered(question.userAnswer)
									? "border-primary-600 bg-primary-200"
									: "border-primary-200 hover:bg-primary-100 bg-white",
							index === currentQuestionIndex && "ring-secondary-700 ring-2 ring-offset-1",
						)}
					>
						{index + 1}
					</button>
				);
			})}
		</div>
	);
}
