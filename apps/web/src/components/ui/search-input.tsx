import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupClear, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

interface SearchInputProps extends Omit<
	React.ComponentProps<typeof InputGroupInput>,
	"onChange" | "value" | "onValueChange"
> {
	value: string;
	onChange: (value: string) => void;
	debounceMs?: number;
}

export function SearchInput({ value, onChange, debounceMs = 500, className, ...props }: SearchInputProps) {
	const [localValue, setLocalValue] = useState(value);
	const [syncedValue, setSyncedValue] = useState(value);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	if (value !== syncedValue) {
		setSyncedValue(value);
		setLocalValue(value);
	}

	const cancel = () => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
	};

	useEffect(cancel, [value]);
	useEffect(() => cancel, []);

	return (
		<InputGroup className={cn("bg-white", className)}>
			<InputGroupAddon>
				<MagnifyingGlassIcon className="size-4" />
			</InputGroupAddon>
			<InputGroupInput
				type="search"
				enterKeyHint="search"
				placeholder="Cari konten..."
				{...props}
				value={localValue}
				onValueChange={(next, details) => {
					cancel();
					setLocalValue(next);
					if (details.reason === "clear-press") {
						onChange(next);
						return;
					}
					timeoutRef.current = setTimeout(() => onChange(next), debounceMs);
				}}
			/>
			<InputGroupClear aria-label="Hapus pencarian">
				<XIcon weight="bold" />
			</InputGroupClear>
		</InputGroup>
	);
}
