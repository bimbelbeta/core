import { AlertDialogAction } from "@/components/ui/alert-dialog";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { ExamNoticeDialog } from "./exam-notice-dialog";

interface TimeUpDialogProps {
	kind: "next" | "completed" | null;
	onContinue: () => void;
}

export function TimeUpDialog({ kind, onContinue }: TimeUpDialogProps) {
	const { unit, unitLower } = useExamUnit();
	const isCompleted = kind === "completed";

	return (
		<ExamNoticeDialog
			open={kind !== null}
			subtitle="Waktu Habis"
			description={
				isCompleted
					? "Waktu tryout sudah habis. Semua jawabanmu dikumpulkan otomatis dan statusmu menjadi selesai."
					: `Waktu ${unitLower} ini sudah habis. Jawabanmu tersimpan otomatis, lanjut ke ${unitLower} berikutnya.`
			}
			action={
				<AlertDialogAction onClick={onContinue}>{isCompleted ? "Lihat Hasil" : `${unit} Berikutnya`}</AlertDialogAction>
			}
		/>
	);
}
