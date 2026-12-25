import { useState } from "react";
import {
	AdminTable,
	AdminTableBody,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
} from "@/components/admin/admin-table";
import { Button } from "@/components/ui/button";
import { ChoiceEditItem } from "./choice-edit-item";
import { ComplexChoiceEditRow } from "./complex-choice-edit-row";
import { CHOICE_CODES } from "./types";
import type { Choice } from "./types";

function focusInput(input: HTMLInputElement | null) {
	input?.focus();
}

export function ChoicesEditor({
	complex,
	choices,
	onChange,
}: {
	complex: boolean;
	choices: Choice[];
	onChange: (choices: Choice[]) => void;
}) {
	const [addedId, setAddedId] = useState<number | null>(null);

	const addChoice = () => {
		const nextCode = CHOICE_CODES[choices.length];
		if (nextCode) {
			const id = -Date.now();
			setAddedId(id);
			onChange([...choices, { id, code: nextCode, content: "", isCorrect: false }]);
		}
	};

	const updateChoice = (id: number, content: string, isCorrect: boolean) => {
		onChange(
			choices.map((choice) => {
				if (choice.id === id) return { ...choice, content, isCorrect };
				if (!complex && isCorrect && choice.isCorrect) return { ...choice, isCorrect: false };
				return choice;
			}),
		);
	};

	const deleteChoice = (id: number) => {
		const filtered = choices.filter((choice) => choice.id !== id);
		onChange(filtered.map((choice, i) => ({ ...choice, code: CHOICE_CODES[i] || choice.code })));
	};

	return (
		<div className="flex flex-col gap-3">
			{complex ? (
				<AdminTableRoot>
					<AdminTable>
						<AdminTableHeader className="hidden sm:table-row">
							<AdminTableHead>Pernyataan</AdminTableHead>
							<AdminTableHead className="w-36">Kunci</AdminTableHead>
							<AdminTableHead className="w-12" />
						</AdminTableHeader>
						<AdminTableBody columns={3}>
							{choices.map((choice) => (
								<ComplexChoiceEditRow
									key={choice.id}
									inputRef={choice.id === addedId ? focusInput : undefined}
									choice={choice}
									onUpdate={(content, isCorrect) => updateChoice(choice.id, content, isCorrect)}
									onDelete={() => deleteChoice(choice.id)}
								/>
							))}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>
			) : (
				<div className="flex flex-col gap-2">
					{choices.map((choice) => (
						<ChoiceEditItem
							key={choice.id}
							inputRef={choice.id === addedId ? focusInput : undefined}
							choice={choice}
							onUpdate={(content, isCorrect) => updateChoice(choice.id, content, isCorrect)}
							onDelete={() => deleteChoice(choice.id)}
						/>
					))}
				</div>
			)}
			{choices.length < 7 && (
				<Button type="button" variant="outline" size="xs" onClick={addChoice} className="self-start">
					{complex ? "Tambah pernyataan" : "Tambah pilihan"}
				</Button>
			)}
		</div>
	);
}
