import { XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
	AlertDialog,
	AlertDialogBody,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

interface ExamNoticeDialogProps {
	open: boolean;
	subtitle: string;
	description: string;
	onClose?: () => void;
	action?: ReactNode;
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
							<Button variant="ghost-muted" size="icon-xs" aria-label="Tutup pemberitahuan" onClick={onClose}>
								<XIcon weight="bold" />
							</Button>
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
