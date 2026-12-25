import { TrashIcon } from "@phosphor-icons/react";
import type { ChangeEvent, Ref } from "react";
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
	inputRef?: Ref<HTMLInputElement>;
	onUpdate: (content: string, isCorrect: boolean) => void;
	onDelete: () => void;
}

export function ChoiceEditItem({ choice, inputRef, onUpdate, onDelete }: ChoiceEditItemProps) {
	return (
		<Item variant={choice.isCorrect ? "success" : "outline"} size="sm" className="flex-nowrap items-start">
			<div className="mt-1.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-200/70 text-xs font-semibold text-neutral-700">
				{choice.code}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-2">
				<Input
					ref={inputRef}
					value={choice.content}
					onChange={(event: ChangeEvent<HTMLInputElement>) => onUpdate(event.target.value, choice.isCorrect)}
					placeholder="Isi pilihan jawaban..."
					aria-label={`Pilihan ${choice.code}`}
				/>
				<label
					htmlFor={`correct-${choice.id}`}
					className="text-muted-foreground flex cursor-(--cursor-interactive) items-center gap-2 self-start"
				>
					<Checkbox
						id={`correct-${choice.id}`}
						checked={choice.isCorrect}
						onCheckedChange={(checked) => onUpdate(choice.content, checked === true)}
					/>
					<span className="text-meta">Jawaban benar</span>
				</label>
			</div>
			<Button type="button" variant="ghost-destructive" size="icon-xs" onClick={onDelete} className="mt-0.5 shrink-0">
				<TrashIcon className="size-4" />
				<span className="sr-only">Hapus pilihan {choice.code}</span>
			</Button>
		</Item>
	);
}
