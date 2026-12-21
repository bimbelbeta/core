import { useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface PremiumGateModalProps {
	isOpen: boolean;
	onClose: () => void;
	contentType?: "content" | "subject" | "tryout";
}

export function PremiumGateModal({ isOpen, onClose, contentType = "content" }: PremiumGateModalProps) {
	const navigate = useNavigate();

	const contentTypeLabels = {
		content: "materi ini",
		subject: "subjek ini",
		tryout: "tryout ini",
	};

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
			<DialogContent size="sm" showCloseButton={false}>
				<DialogHeader>
					<DialogTitle>Konten khusus premium</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>
						Berlangganan paket premium untuk membuka akses ke {contentTypeLabels[contentType]}.
					</DialogDescription>
				</DialogBody>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Tutup
					</Button>
					<Button onClick={() => navigate({ to: "/premium" })}>Lihat paket premium</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
