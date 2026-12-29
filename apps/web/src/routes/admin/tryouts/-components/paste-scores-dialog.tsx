import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Typography } from "@/components/ui/typography";
import { isValidScore, MAX_SCORE } from "../-utils/is-valid-score";

interface PasteScoresDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	expectedCount: number;
	onPaste: (scores: string[]) => void;
}

const parseScores = (value: string) =>
	value
		.split(/[\s,;]+/)
		.map((token) => token.trim())
		.filter((token) => token !== "");

export function PasteScoresDialog({ open, onOpenChange, expectedCount, onPaste }: PasteScoresDialogProps) {
	const [text, setText] = useState("");
	const [error, setError] = useState<string | null>(null);

	const parsedScores = parseScores(text);

	const handlePaste = () => {
		setError(null);

		if (parsedScores.length > expectedCount) {
			setError(`Maksimal ${expectedCount} skor, ditemukan ${parsedScores.length}.`);
			return;
		}

		const invalidScores: number[] = [];
		for (const [i, score] of parsedScores.entries()) {
			if (!isValidScore(score)) invalidScores.push(i + 1);
		}

		if (invalidScores.length > 0) {
			setError(`Skor ke-${invalidScores.join(", ")} harus angka antara 0 dan ${MAX_SCORE}.`);
			return;
		}

		onPaste(parsedScores);
		setText("");
	};

	const handleClose = (isOpen: boolean) => {
		if (!isOpen) {
			setText("");
			setError(null);
		}
		onOpenChange(isOpen);
	};

	return (
		<Dialog open={open} onOpenChange={handleClose}>
			<DialogContent size="sm">
				<DialogHeader>
					<DialogTitle>Tempel skor</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>
						Tempel skor mulai dari 1 jawaban benar, dipisah baris, spasi, atau koma. Sisanya memakai rumus linear.
					</DialogDescription>
					<Textarea
						value={text}
						onChange={(event) => setText(event.target.value)}
						placeholder={"167\n333\n500\n..."}
						rows={10}
					/>
					<Typography variant="caption" tabularNums>
						{parsedScores.length} / {expectedCount} skor
					</Typography>
					{error && (
						<Typography variant="body" tone="destructive">
							{error}
						</Typography>
					)}
				</DialogBody>
				<DialogFooter>
					<Button size="xs" type="button" onClick={handlePaste} disabled={parsedScores.length === 0}>
						Terapkan
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
