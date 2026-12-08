import { useEffect, useRef, useState } from "react";

export function useDebouncedReorder<T>(items: T[] | undefined, onReorder?: (newItems: T[]) => void, delayMs = 800) {
	const [localItems, setLocalItems] = useState(items);
	const [syncedItems, setSyncedItems] = useState(items);
	const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	if (items !== syncedItems) {
		setSyncedItems(items);
		setLocalItems(items);
	}

	useEffect(() => {
		return () => {
			if (debounceRef.current) {
				clearTimeout(debounceRef.current);
			}
		};
	}, []);

	const handleReorder = (newItems: T[]) => {
		setLocalItems(newItems);

		if (debounceRef.current) {
			clearTimeout(debounceRef.current);
		}

		debounceRef.current = setTimeout(() => {
			onReorder?.(newItems);
		}, delayMs);
	};

	return { localItems, handleReorder };
}
