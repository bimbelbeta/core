import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { useExamUnit } from "../-hooks/use-exam-unit";

interface TimeUpDialogProps {
	kind: "next" | "completed" | null;
	onContinue: () => void;
}

export function TimeUpDialog({ kind, onContinue }: TimeUpDialogProps) {
	const { unit, unitLower } = useExamUnit();
	const isCompleted = kind === "completed";

	return (
		<AlertDialog open={kind !== null}>
			<AlertDialogContent className="sm:max-w-104">
				<AlertDialogHeader>
					<div className="flex flex-col text-left">
						<AlertDialogTitle>Pemberitahuan</AlertDialogTitle>
						<Typography variant="caption" tone="default">
							Waktu Habis
						</Typography>
					</div>
					<Separator />
				</AlertDialogHeader>
				<AlertDialogDescription>
					{isCompleted
						? "Waktu tryout sudah habis. Semua jawabanmu dikumpulkan otomatis dan statusmu menjadi selesai."
						: `Waktu ${unitLower} ini sudah habis. Jawabanmu tersimpan otomatis, lanjut ke ${unitLower} berikutnya.`}
				</AlertDialogDescription>
				<AlertDialogFooter>
					<AlertDialogAction onClick={onContinue}>
						{isCompleted ? "Lihat Hasil" : `${unit} Berikutnya`}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
