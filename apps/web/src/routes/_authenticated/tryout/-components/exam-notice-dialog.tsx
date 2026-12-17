import { XIcon } from "@phosphor-icons/react";
import type * as React from "react";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Typography } from "@/components/ui/typography";

interface ExamNoticeDialogProps {
	open: boolean;
	subtitle: string;
	description: string;
	onClose?: () => void;
	action?: React.ReactNode;
}

export function ExamNoticeDialog({ open, subtitle, description, onClose, action }: ExamNoticeDialogProps) {
	return (
		<AlertDialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose?.()}>
			<AlertDialogContent size="sm">
				<AlertDialogHeader>
					<div className="flex items-start justify-between gap-3 text-left">
						<div className="flex flex-col gap-0.5">
							<AlertDialogTitle>Pemberitahuan</AlertDialogTitle>
							<Typography variant="caption">{subtitle}</Typography>
						</div>
						{onClose && (
							<button
								type="button"
								aria-label="Tutup pemberitahuan"
								onClick={onClose}
								className="text-muted-foreground hover:bg-primary-1000/7 hover:text-foreground focus-visible:ring-ring inline-flex size-7 shrink-0 items-center justify-center rounded-lg transition duration-150 ease-(--ease-out) focus-visible:ring-2 focus-visible:outline-hidden active:scale-90"
							>
								<XIcon weight="bold" className="size-4" />
							</button>
						)}
					</div>
				</AlertDialogHeader>
				<AlertDialogBody>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogBody>
				{action && <AlertDialogFooter>{action}</AlertDialogFooter>}
			</AlertDialogContent>
		</AlertDialog>
	);
}
