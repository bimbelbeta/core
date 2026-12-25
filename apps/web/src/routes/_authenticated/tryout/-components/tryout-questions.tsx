import { WifiSlashIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useIsReconnecting } from "../-hooks/use-answer-autosave";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { QuestionBody } from "./question-body";
import { QuestionFooter } from "./question-footer";
import { QuestionHeader } from "./question-header";

export function TryoutQuestions() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const { unit } = useExamUnit();
	const { currentQuestion } = useExamQuestions();
	const isReconnecting = useIsReconnecting();

	if (data?.currentSubtest?.status !== "ongoing") return null;

	return (
		<div className="enter-fade flex min-h-0 flex-1 flex-col max-lg:pb-16 max-sm:pb-24">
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
				{currentQuestion ? (
					<QuestionBody />
				) : (
					<div className="flex flex-1 items-center justify-center rounded-lg border p-4">
						<EmptyState title={`${unit} ini belum punya soal`} desc="Selesaikan untuk melanjutkan tryout." />
					</div>
				)}
				<QuestionFooter />
			</Card>
		</div>
	);
}
