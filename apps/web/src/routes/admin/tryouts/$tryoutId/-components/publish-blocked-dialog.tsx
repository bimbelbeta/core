import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogBody,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { orpc } from "@/lib/orpc";

export function PublishBlockedDialog({
	tryoutId,
	open,
	onOpenChange,
}: {
	tryoutId: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const navigate = useNavigate();
	const { data } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	if (!data) return null;

	const emptySubtests = data.subtests.filter((subtest) => subtest.questionCount === 0);

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent className="text-left">
				<AlertDialogHeader>
					<AlertDialogTitle className="wrap-anywhere">“{data.tryout.title}” belum bisa diterbitkan</AlertDialogTitle>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription className="wrap-anywhere">
						{data.subtests.length === 0
							? "Tryout ini belum punya subtest, jadi siswa tidak bisa mengerjakannya. Tambahkan minimal 1 subtest dulu."
							: `Subtest ini belum punya soal: ${emptySubtests.map((subtest) => subtest.name).join(", ")}. Tambahkan soal atau hapus subtestnya dulu.`}
					</AlertDialogDescription>
				</AlertDialogBody>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Tutup</AlertDialogCancel>
					<AlertDialogAction
						size="xs"
						onClick={() =>
							navigate({
								to: "/admin/tryouts/$tryoutId",
								params: { tryoutId: tryoutId.toString() },
								search: { tab: "subtests" },
							})
						}
					>
						Buka tab subtest
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
