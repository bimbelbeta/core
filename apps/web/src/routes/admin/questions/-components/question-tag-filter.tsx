import { CaretDownIcon, TagIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface QuestionTagFilterProps {
	value: string;
	onChange: (value: string | undefined) => void;
}

export function QuestionTagFilter({ value, onChange }: QuestionTagFilterProps) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(value);

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) setDraft(value);
		setOpen(nextOpen);
	};

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange(draft);
		setOpen(false);
	};

	const handleClear = () => {
		setDraft("");
		onChange(undefined);
		setOpen(false);
	};

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<PopoverTrigger variant="segment" data-slot="tag-filter">
				<TagIcon weight={value ? "bold" : "regular"} />
				{value ? (
					<>
						<span className="sr-only">Filter tag:</span>
						<span className="hidden max-w-28 truncate sm:inline">{value}</span>
						<span className="tabular-nums sm:hidden">1</span>
					</>
				) : (
					"Tag"
				)}
				<CaretDownIcon className="text-muted-foreground max-sm:hidden" />
			</PopoverTrigger>
			<PopoverContent align="end" className="w-64">
				<form onSubmit={handleSubmit} className="flex flex-col gap-3">
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="question-tag-filter">Tag</Label>
						<Input
							id="question-tag-filter"
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
							placeholder="Contoh: aljabar"
						/>
					</div>
					<div className="flex items-center justify-end gap-2">
						{value && (
							<Button type="button" variant="outline" size="xs" onClick={handleClear}>
								Hapus tag
							</Button>
						)}
						<Button type="submit" size="xs">
							Terapkan
						</Button>
					</div>
				</form>
			</PopoverContent>
		</Popover>
	);
}
