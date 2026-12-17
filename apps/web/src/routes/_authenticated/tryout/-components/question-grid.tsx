import { ListIcon, XCircleIcon } from "@phosphor-icons/react";
import { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function QuestionGridToggle() {
	const [open, setOpen] = useState(false);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger render={<Button size="xs" />}>
				<ListIcon className="size-5" />
				Daftar Soal
			</PopoverTrigger>
			<PopoverContent align="end" className="w-auto">
				<div className="flex items-center justify-between gap-4">
					<Typography variant="subtitle3">Daftar Soal</Typography>
					<button
						type="button"
						aria-label="Tutup daftar soal"
						onClick={() => setOpen(false)}
						className="hover:text-secondary-700 rounded-full transition duration-150 ease-(--ease-out) active:scale-90"
					>
						<XCircleIcon className="size-6" />
					</button>
				</div>
				<Separator className="my-3" />
				<QuestionGrid />
			</PopoverContent>
		</Popover>
	);
}

const QuestionGrid = memo(function QuestionGrid() {
	const currentQuestionIndex = useTryoutStore((state) => state.currentQuestionIndex);
	const raguRaguIds = useTryoutStore((state) => state.raguRaguIds);
	const answers = useTryoutStore((state) => state.answers);
	const complexAnswers = useTryoutStore((state) => state.complexAnswers);
	const essayAnswers = useTryoutStore((state) => state.essayAnswers);
	const questions = useTryoutStore((state) => state.questions);
	const setCurrentQuestionIndex = useTryoutStore((state) => state.setCurrentQuestionIndex);

	return (
		<div className="grid grid-cols-5 gap-x-5 gap-y-4 px-2 pb-1">
			{questions.map((question, index) => {
				const isDoubtful = raguRaguIds.has(question.id) || question.userAnswer?.isDoubtful;
				const isAnswered =
					answers[question.id] !== undefined ||
					(complexAnswers[question.id]?.length ?? 0) > 0 ||
					(question.userAnswer?.selectedChoiceId !== null && question.userAnswer?.selectedChoiceId !== undefined) ||
					(question.userAnswer?.selectedChoiceIds?.length ?? 0) > 0 ||
					(essayAnswers[question.id]?.trim().length ?? 0) > 0 ||
					(question.userAnswer?.essayAnswer?.trim().length ?? 0) > 0;

				return (
					<button
						key={question.id}
						type="button"
						aria-current={index === currentQuestionIndex ? "step" : undefined}
						onClick={() => setCurrentQuestionIndex(index)}
						className={cn(
							"text-neutral-1000 flex h-10 min-w-11 items-center justify-center rounded-md border tabular-nums transition duration-150 ease-(--ease-out) active:scale-95",
							isDoubtful
								? "border-yellow-200 bg-yellow-100"
								: isAnswered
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
});
