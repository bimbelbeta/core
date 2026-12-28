import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Typography } from "@/components/ui/typography";

export function PracticeQuestion({
	questionNumber,
	totalQuestions,
	question,
	answer,
}: {
	questionNumber: number;
	totalQuestions: number;
	question: React.ReactNode;
	answer: React.ReactNode;
}) {
	return (
		<div className="flex flex-col rounded-lg border p-4">
			<Typography weight="medium" tone="muted" tabularNums>
				Soal {questionNumber}/{totalQuestions}
			</Typography>
			<div>{question}</div>

			<Collapsible className="mt-4">
				<CollapsibleTrigger render={<Button variant="outline-secondary" size="sm" className="group" />}>
					<EyeIcon className="group-data-open:hidden" />
					<span className="group-data-open:hidden">Lihat jawaban</span>
					<EyeSlashIcon className="hidden group-data-open:block" />
					<span className="hidden group-data-open:inline">Sembunyikan jawaban</span>
				</CollapsibleTrigger>
				<CollapsibleContent>
					<div className="text-muted-foreground pt-4 text-sm">{answer}</div>
				</CollapsibleContent>
			</Collapsible>
		</div>
	);
}
