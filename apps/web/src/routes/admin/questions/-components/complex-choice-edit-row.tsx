import { TrashIcon } from "@phosphor-icons/react";
import type { ChangeEvent, Ref } from "react";
import { AdminTableCell, AdminTableRow } from "@/components/admin/admin-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ComplexChoiceEditRowProps {
	choice: {
		id: number;
		code: string;
		content: string;
		isCorrect: boolean;
	};
	inputRef?: Ref<HTMLInputElement>;
	onUpdate: (content: string, isCorrect: boolean) => void;
	onDelete: () => void;
}

export function ComplexChoiceEditRow({ choice, inputRef, onUpdate, onDelete }: ComplexChoiceEditRowProps) {
	return (
		<AdminTableRow tone={choice.isCorrect ? "success" : "default"}>
			<AdminTableCell>
				<Input
					ref={inputRef}
					value={choice.content}
					onChange={(event: ChangeEvent<HTMLInputElement>) => onUpdate(event.target.value, choice.isCorrect)}
					placeholder="Isi jawaban..."
					aria-label={`Pernyataan ${choice.code}`}
				/>
			</AdminTableCell>
			<AdminTableCell>
				<div className="flex items-center justify-center gap-2">
					<Button
						type="button"
						variant={choice.isCorrect ? "default" : "outline"}
						size="xs"
						onClick={() => onUpdate(choice.content, true)}
						aria-pressed={choice.isCorrect}
						aria-label={`Tandai pilihan ${choice.code} benar`}
					>
						Benar
					</Button>
					<Button
						type="button"
						variant={!choice.isCorrect ? "default" : "outline"}
						size="xs"
						onClick={() => onUpdate(choice.content, false)}
						aria-pressed={!choice.isCorrect}
						aria-label={`Tandai pilihan ${choice.code} salah`}
					>
						Salah
					</Button>
				</div>
			</AdminTableCell>
			<AdminTableCell>
				<Button
					type="button"
					variant="ghost-destructive"
					size="icon-xs"
					onClick={onDelete}
					aria-label={`Hapus pilihan ${choice.code}`}
				>
					<TrashIcon className="size-4" />
				</Button>
			</AdminTableCell>
		</AdminTableRow>
	);
}
