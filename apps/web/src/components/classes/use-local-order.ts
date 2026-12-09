import { useState } from "react";

export function useLocalOrder<L extends unknown[] | undefined>(
	items: L,
	onReorder?: (newItems: Exclude<L, undefined>) => void,
) {
	const [localItems, setLocalItems] = useState<L>(items);
	const [syncedItems, setSyncedItems] = useState(items);

	if (items !== syncedItems) {
		setSyncedItems(items);
		setLocalItems(items);
	}

	const handleReorder = (newItems: Exclude<L, undefined>) => {
		setLocalItems(newItems);
		onReorder?.(newItems);
	};

	return { localItems, handleReorder };
}
