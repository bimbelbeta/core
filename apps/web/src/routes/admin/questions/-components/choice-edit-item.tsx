import { TrashIcon } from "@phosphor-icons/react";
import type { ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Item } from "@/components/ui/item";

interface ChoiceEditItemProps {
	choice: {
		id: number;
		code: string;
		content: string;
		isCorrect: boolean;
	};
	onUpdate: (content: string, isCorrect: boolean) => void;
	onDelete: () => void;
}

export function ChoiceEditItem({ choice, onUpdate, onDelete }: ChoiceEditItemProps) {
	return (
		<Item variant={choice.isCorrect ? "success" : "outline"} size="sm" className="flex-nowrap items-center">
			<div className="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold">
				{choice.code}
			</div>
			<Input
				value={choice.content}
				onChange={(e: ChangeEvent<HTMLInputElement>) => onUpdate(e.target.value, choice.isCorrect)}
				placeholder="Isi pilihan jawaban..."
				className="min-w-0 flex-1"
			/>
			<label
				htmlFor={`correct-${choice.id}`}
				className="text-muted-foreground flex shrink-0 cursor-(--cursor-interactive) items-center gap-2"
			>
				<Checkbox
					id={`correct-${choice.id}`}
					checked={choice.isCorrect}
					onCheckedChange={(checked) => onUpdate(choice.content, checked === true)}
				/>
				<span className="text-meta hidden sm:inline">Benar</span>
			</label>
			<Button type="button" variant="ghost-destructive" size="icon-xs" onClick={onDelete} className="shrink-0">
				<TrashIcon className="size-4" />
				<span className="sr-only">Hapus pilihan {choice.code}</span>
			</Button>
		</Item>
	);
}
