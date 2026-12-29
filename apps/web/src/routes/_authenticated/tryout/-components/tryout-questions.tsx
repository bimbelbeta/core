import { WarningCircleIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useIsReconnecting } from "../-hooks/use-answer-autosave";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useExamShortcuts } from "../-hooks/use-exam-shortcuts";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { QuestionBody } from "./question-body";
import { QuestionFooter } from "./question-footer";
import { QuestionHeader } from "./question-header";

export function TryoutQuestions() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const { unit } = useExamUnit();
	const { questions, currentQuestion } = useExamQuestions();
	const rejections = useTryoutStore((state) => state.rejections);
	const isReconnecting = useIsReconnecting();

	useExamShortcuts();

	if (data?.currentSubtest?.status !== "ongoing") return null;

	return (
		<div className="enter-fade pb-exam-bar flex min-h-0 flex-1 flex-col">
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
				{questions.map(
					({ id }, index) =>
						rejections[id] && (
							<Alert key={id} variant="danger">
								<WarningCircleIcon />
								<AlertDescription>
									Jawaban soal {index + 1} belum tersimpan. {rejections[id]}
								</AlertDescription>
							</Alert>
						),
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
