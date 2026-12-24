import { ArrowCounterClockwiseIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { InputGroup, InputGroupAddon, InputGroupClear, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { searchSegment } from "./surfaces";

interface SearchInputProps extends Omit<
	React.ComponentProps<typeof InputGroupInput>,
	"onChange" | "value" | "onValueChange"
> {
	value: string;
	onChange: (value: string) => void;
	debounceMs?: number;
	/** Filter controls shown at the end of the bar, followed by a reset button. */
	filters?: ReactNode;
	/** Clears search and filters. Leave it out while there is nothing to clear. */
	onReset?: () => void;
}

export function SearchInput({
	value,
	onChange,
	debounceMs = 500,
	filters,
	onReset,
	className,
	placeholder = "Cari konten...",
	...props
}: SearchInputProps) {
	const [localValue, setLocalValue] = useState(value);
	const [syncedValue, setSyncedValue] = useState(value);
	const inputRef = useRef<HTMLInputElement>(null);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	if (value !== syncedValue) {
		setSyncedValue(value);
		setLocalValue(value);
	}

	const cancel = () => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
	};

	useShortcut("/", () => inputRef.current?.focus(), { layer: inputRef, description: "Cari" });

	useEffect(cancel, [value]);
	useEffect(() => cancel, []);

	return (
		<InputGroup className={cn("bg-white", className)}>
			<InputGroupAddon>
				<MagnifyingGlassIcon className="size-4" />
			</InputGroupAddon>
			<InputGroupInput
				ref={inputRef}
				type="search"
				className="text-ellipsis [&::-webkit-search-cancel-button]:hidden"
				aria-keyshortcuts="/"
				enterKeyHint="search"
				placeholder={placeholder}
				aria-label={placeholder}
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
			{!localValue && (
				<InputGroupAddon
					align="inline-end"
					aria-hidden
					className="group-has-[input:focus]/input-group:hidden pointer-coarse:hidden"
				>
					<kbd className="bg-muted flex size-5 items-center justify-center border font-sans text-xs">/</kbd>
				</InputGroupAddon>
			)}
			<InputGroupClear aria-label="Hapus pencarian">
				<XIcon weight="bold" />
			</InputGroupClear>
			{filters && (
				<div className="order-last flex h-full shrink-0 items-center">
					{filters}
					<button
						type="button"
						aria-label="Hapus pencarian dan filter"
						title="Hapus pencarian dan filter"
						disabled={!onReset && !localValue}
						onClick={() => {
							cancel();
							setLocalValue("");
							onReset?.();
						}}
						className={cn(
							searchSegment,
							"disabled:text-muted-foreground/50 w-9 justify-center rounded-r-[5px] px-0 [&_svg]:size-4",
						)}
					>
						<ArrowCounterClockwiseIcon />
					</button>
				</div>
			)}
		</InputGroup>
	);
}
