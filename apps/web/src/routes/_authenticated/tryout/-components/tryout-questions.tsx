import { WifiSlashIcon } from "@phosphor-icons/react";
import { useParams } from "@tanstack/react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useAnswerAutosave } from "../-hooks/use-answer-autosave";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { QuestionBody } from "./question-body";
import { QuestionFooter } from "./question-footer";
import { QuestionHeader } from "./question-header";

export function TryoutQuestions() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { currentQuestion } = useExamQuestions();
	const { isReconnecting } = useAnswerAutosave(parseRouteParamToNumber(rawTryoutId));

	if (!currentQuestion) return null;

	return (
		<div className="enter-view flex min-h-0 flex-1 flex-col">
			<Card variant="panel" className="flex-1">
				<QuestionHeader />
				{isReconnecting && (
					<Alert variant="info">
						<WifiSlashIcon />
						<AlertDescription>
							Koneksi terputus. Jawabanmu dikirim lagi otomatis, jangan tutup halaman ini.
						</AlertDescription>
					</Alert>
				)}
				<QuestionBody />
				<QuestionFooter />
			</Card>
		</div>
	);
}
