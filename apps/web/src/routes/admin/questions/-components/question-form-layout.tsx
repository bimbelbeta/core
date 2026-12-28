import { AdminBackButton, AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Typography } from "@/components/ui/typography";

export function QuestionFormLayout({
	questionId,
	inDialog,
	onBack,
	actions,
	children,
}: {
	questionId?: number;
	inDialog?: boolean;
	onBack: () => void;
	actions: React.ReactNode;
	children: React.ReactNode;
}) {
	if (inDialog) {
		return (
			<>
				<DialogBody variant="plain">{children}</DialogBody>
				<DialogFooter className="flex-row flex-wrap *:flex-1 max-sm:*:data-[slot=action-error]:order-first max-sm:*:data-[slot=action-error]:basis-full sm:*:flex-none">
					{actions}
				</DialogFooter>
			</>
		);
	}

	return (
		<AdminPageRoot className="max-w-none sm:gap-5">
			<AdminPageHeader actions={actions}>
				<AdminBackButton onClick={onBack}>{questionId ? "Kembali ke soal" : "Kembali ke bank soal"}</AdminBackButton>
				<Typography variant="title" weight="bold">
					{questionId ? `Edit soal #${questionId}` : "Buat soal"}
				</Typography>
				{!questionId && (
					<Typography variant="body" tone="muted">
						Soal baru masuk ke bank soal.
					</Typography>
				)}
			</AdminPageHeader>

			<AdminPageContent>{children}</AdminPageContent>
		</AdminPageRoot>
	);
}
