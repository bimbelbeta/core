import { DotsSixVerticalIcon } from "@phosphor-icons/react";
import { createChange, createReorder, definePrimitive } from "@ui-sdk/core";
import type { ChangeDetails, ReorderDraft } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type SortableOptions = {
	value?: string[];
	onValueChange?: (value: string[], details: ChangeDetails<"drag" | "move-key" | "imperative">) => void;
	label?: (key: string) => string | undefined;
};

const sortable = definePrimitive({
	name: "sortable-list",
	options: { value: "list", onValueChange: "callback", label: "value" },
	controlled: ["value"],
	state: (options: SortableOptions): { value: string[]; moving: ReorderDraft | null } => ({
		value: options.value ?? [],
		moving: null,
	}),
	sync: (options) => (options.value === undefined ? {} : { value: options.value }),
	api: (context) => {
		const change = createChange(context);
		return {
			labelOf: (key: string) => context.options().label?.(key) ?? key,
			reorder: createReorder(context, {
				slot: "item",
				key: "value",
				draft: "moving",
				set: (value, details) => change("value", value, details),
				label: (key) => context.options().label?.(key),
				message: (message) => {
					if (message.type === "grab") {
						return `${message.label} diangkat, posisi ${message.position} dari ${message.total}.`;
					}
					if (message.type === "move") return `${message.label}, posisi ${message.position} dari ${message.total}.`;
					if (message.type === "drop") return `${message.label} diletakkan di posisi ${message.position}.`;
					return `${message.label} dikembalikan.`;
				},
			}),
		};
	},
	slots: (slot) => ({
		root: slot<object, { order: string[] }>({
			state: (state, { api }) => ({ order: api.reorder.order(state) }),
			attrs: () => ({ role: "list" }),
		}),
		item: slot<{ value: string }>({
			props: { value: "string" },
			attrs: (state, part) => ({
				role: "listitem",
				"data-dragging": part.api.reorder.dragging(state, part.key) ? "" : undefined,
				"data-moving": part.api.reorder.moving(state, part.key) ? "" : undefined,
			}),
			bind: (element, part) => part.api.reorder.bind(element, part),
		}),
		handle: slot<{ value?: string }>({
			props: { value: { kind: "string", from: "item", required: true } },
			attrs: (_state, { key, api }) => ({
				type: "button",
				"aria-label": `Ubah urutan ${api.labelOf(key)}`,
				style: "touch-action:none",
			}),
			on: {
				keydown: (event, { api, key }) => api.reorder.keydown(event, key),
				pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, key),
			},
		}),
	}),
});

const parts = createParts(sortable, { root: "div", item: "div", handle: "button" });

function SortableList<T>({
	items,
	getKey,
	getLabel,
	onReorder,
	children,
}: {
	items: T[];
	getKey: (item: T) => string;
	getLabel: (item: T) => string;
	onReorder?: (items: T[]) => void;
	children: (item: T, index: number) => ReactNode;
}) {
	const [localItems, setLocalItems] = useState(items);
	const [syncedItems, setSyncedItems] = useState(items);
	if (items !== syncedItems) {
		setSyncedItems(items);
		setLocalItems(items);
	}
	const byKey = new Map(localItems.map((item) => [getKey(item), item]));

	return (
		<parts.Root
			value={localItems.map(getKey)}
			onValueChange={(order) => {
				const next = order.map((key) => byKey.get(key)).filter((item) => item !== undefined);
				setLocalItems(next);
				onReorder?.(next);
			}}
			label={(key) => {
				const item = byKey.get(key);
				return item && getLabel(item);
			}}
			className="flex flex-col gap-2"
		>
			{({ order }) =>
				order.map((key, index) => {
					const item = byKey.get(key);
					if (item === undefined) return null;
					return (
						<parts.Item
							key={key}
							value={key}
							className="data-moving:ring-ring/50 data-dragging:bg-card rounded-lg data-dragging:relative data-dragging:z-10 data-dragging:translate-x-(--drag-x) data-dragging:translate-y-(--drag-y) data-dragging:shadow-lg data-moving:ring-2"
						>
							{children(item, index)}
						</parts.Item>
					);
				})
			}
		</parts.Root>
	);
}

const handleVariants = {
	default: "hover:bg-muted size-8 rounded-lg",
	boxed: "bg-muted size-8 rounded-sm border",
	inline: "size-5 rounded-sm",
} as const;

function SortableHandle({
	className,
	variant = "default",
	...props
}: Omit<ComponentProps<typeof parts.Handle>, "className"> & {
	className?: string;
	variant?: keyof typeof handleVariants;
}) {
	return (
		<parts.Handle
			className={cn(
				"text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex shrink-0 cursor-grab touch-none items-center justify-center transition-[color,background-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-2 active:scale-95 active:cursor-grabbing",
				handleVariants[variant],
				className,
			)}
			{...props}
		>
			<DotsSixVerticalIcon className="size-4" weight="bold" />
		</parts.Handle>
	);
}

export { SortableHandle, SortableList };
