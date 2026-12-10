import { XCircleIcon } from "@phosphor-icons/react";
import type * as React from "react";
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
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
			<AlertDialogContent className="sm:max-w-104">
				<AlertDialogHeader>
					<div className="flex items-start justify-between gap-3 text-left">
						<div className="flex flex-col">
							<AlertDialogTitle>Pemberitahuan</AlertDialogTitle>
							<Typography variant="caption" tone="default">
								{subtitle}
							</Typography>
						</div>
						{onClose && (
							<button
								type="button"
								aria-label="Tutup pemberitahuan"
								onClick={onClose}
								className="hover:text-secondary-700 rounded-full transition-colors"
							>
								<XCircleIcon className="size-6" />
							</button>
						)}
					</div>
					<Separator />
				</AlertDialogHeader>
				<AlertDialogDescription>{description}</AlertDialogDescription>
				{action && <AlertDialogFooter>{action}</AlertDialogFooter>}
			</AlertDialogContent>
		</AlertDialog>
	);
}
