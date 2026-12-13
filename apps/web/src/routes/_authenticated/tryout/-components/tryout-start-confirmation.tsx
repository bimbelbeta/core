import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { orpc } from "@/lib/orpc";
import { TargetSelectionForm } from "@/routes/_authenticated/-components/target-selection-dialog";

interface TryoutStartConfirmationProps {
	children: React.ReactElement;
	disabled?: boolean;
	tryoutId: number;
	isUtbk: boolean;
}

export function TryoutStartConfirmation({
	children,
	disabled = false,
	tryoutId,
	isUtbk,
}: TryoutStartConfirmationProps) {
	const navigate = useNavigate();
	const targetUniversityQuery = useQuery({
		...orpc.userSettings.findTarget.queryOptions(),
		enabled: isUtbk,
	});
	const needsTarget = isUtbk && targetUniversityQuery.isSuccess && !targetUniversityQuery.data.studyProgram;

	const openSubtestList = () =>
		navigate({ to: "/tryout/daftar-subtes/$tryoutId", params: { tryoutId: tryoutId.toString() } });

	return (
		<Dialog>
			<DialogTrigger
				render={children}
				disabled={disabled}
				onClick={(event) => {
					if (needsTarget) return;
					event.preventDefault();
					openSubtestList();
				}}
			/>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Masukkan Target Universitas</DialogTitle>
					<DialogDescription>Nantinya, akan kita bandingkan passing grade</DialogDescription>
				</DialogHeader>
				<TargetSelectionForm onSaved={openSubtestList} submitLabel="Mulai Sekarang" />
			</DialogContent>
		</Dialog>
	);
}
