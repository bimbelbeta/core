import { QuestionTypeSchema } from "@bimbelbeta/contract/common/enums";
import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const QUESTION_TYPE_OPTIONS = [
	{ value: "multiple_choice", label: "Pilihan Ganda" },
	{ value: "multiple_choice_complex", label: "Pilihan Ganda Kompleks" },
	{ value: "essay", label: "Isian" },
] as const satisfies readonly { value: QuestionType; label: string }[];

export function QuestionTypeSwitcher({
	value,
	onChange,
}: {
	value: QuestionType;
	onChange: (type: QuestionType) => void;
}) {
	return (
		<ToggleGroup
			variant="brand"
			value={value}
			onValueChange={(next) => {
				if (QuestionTypeSchema.allows(next)) onChange(next);
			}}
			aria-label="Tipe soal"
			className="grid w-full grid-cols-1 sm:w-auto sm:grid-cols-3"
		>
			{QUESTION_TYPE_OPTIONS.map((option) => (
				<ToggleGroupItem key={option.value} value={option.value} className="sm:min-w-40">
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
