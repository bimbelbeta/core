import { XIcon } from "@phosphor-icons/react";
import { Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxInput } from "@ui-sdk/react/combobox";
import { cn } from "@/lib/utils";

interface TagInputProps {
	value: string[];
	onChange: (tags: string[]) => void;
	placeholder?: string;
	maxLength?: number;
	className?: string;
}

export function TagInput({ value, onChange, placeholder = "Tambah tag...", maxLength, className }: TagInputProps) {
	const full = maxLength !== undefined && value.length >= maxLength;

	return (
		<div className={cn("space-y-2", className)}>
			<Combobox<string, true> multiple value={value} onValueChange={onChange} maxSelected={maxLength} allowCustomValue>
				<ComboboxChips className="border-input focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 text-sm focus-within:ring-[3px]">
					{value.map((tag) => (
						<ComboboxChip
							key={tag}
							value={tag}
							className="bg-muted text-foreground/80 data-highlighted:ring-ring/50 inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2 text-xs font-medium data-highlighted:ring-2"
						>
							{tag}
							<ComboboxChipRemove
								aria-label={`Hapus tag ${tag}`}
								className="hover:bg-destructive rounded-full p-0.5 hover:text-white"
							>
								<XIcon className="size-3" />
							</ComboboxChipRemove>
						</ComboboxChip>
					))}
					<ComboboxInput
						placeholder={full ? undefined : placeholder}
						disabled={full}
						className="placeholder:text-muted-foreground min-w-24 flex-1 bg-transparent outline-none"
					/>
				</ComboboxChips>
			</Combobox>
			{maxLength !== undefined && (
				<p className="text-muted-foreground text-meta">
					{value.length} / {maxLength} tag
				</p>
			)}
		</div>
	);
}
