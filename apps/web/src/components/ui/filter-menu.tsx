import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, CheckIcon, FunnelSimpleIcon } from "@phosphor-icons/react";
import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuItemIndicator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from "@ui-sdk/react/menu";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { popupSurface, searchSegment } from "./surfaces";

type FilterOption = {
	value: string;
	label: ReactNode;
};

type FilterField = {
	key: string;
	label: string;
	icon?: ReactNode;
	value: string;
	emptyValue?: string;
	options: FilterOption[];
	onValueChange: (value: string) => void;
};

const popupClassName = cn(popupSurface, "z-50 min-w-48 p-1");
/** In a sheet the submenu shows inside its parent, which already has the handle, edges, and padding. */
const subSheetClassName =
	"sheet:rounded-none sheet:border-0 sheet:p-0! sheet:shadow-none sheet:before:hidden sheet:max-h-none sheet:overflow-visible";
const itemClassName =
	"data-highlighted:bg-accent data-highlighted:text-accent-foreground flex cursor-(--cursor-interactive) items-center gap-2 rounded-sm px-2 py-1.5 in-sheet:py-3 text-sm outline-hidden select-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

function emptyValueOf(field: FilterField) {
	return field.emptyValue ?? "all";
}

function FilterOptions({ field }: { field: FilterField }) {
	return field.options.map((option) => (
		<MenuCheckboxItem
			key={option.value}
			value={`${field.key}:${option.value}`}
			checked={field.value === option.value}
			onCheckedChange={(checked) => field.onValueChange(checked ? option.value : emptyValueOf(field))}
			className={itemClassName}
		>
			<span className="border-input flex size-4 shrink-0 items-center justify-center rounded-sm border">
				<MenuItemIndicator>
					<CheckIcon weight="bold" className="size-3" />
				</MenuItemIndicator>
			</span>
			{option.label}
		</MenuCheckboxItem>
	));
}

/** The filter segment of a search bar: pass it to `SearchInput`'s `filters`. */
function FilterMenu({ fields }: { fields: FilterField[] }) {
	const activeFields = fields.filter((field) => field.value !== emptyValueOf(field));
	const [onlyField] = fields.length === 1 ? fields : [];

	return (
		<Menu presentation="auto">
			<MenuTrigger data-slot="filter-menu" className={cn(searchSegment, "[&_svg]:size-4 [&_svg]:shrink-0")}>
				<FunnelSimpleIcon weight={activeFields.length > 0 ? "bold" : "regular"} />
				{activeFields.length > 0 ? (
					<>
						<span className="sr-only">Filter:</span>
						<span className="hidden items-center gap-2 sm:flex">
							{activeFields.map((field) => (
								<span key={field.key}>
									{field.options.find((option) => option.value === field.value)?.label ?? field.value}
								</span>
							))}
						</span>
						<span className="tabular-nums sm:hidden">{activeFields.length}</span>
					</>
				) : (
					"Filter"
				)}
				<CaretDownIcon className="text-muted-foreground max-sm:hidden" />
			</MenuTrigger>
			<MenuContent align="end" sideOffset={4} className={popupClassName}>
				{onlyField ? (
					<FilterOptions field={onlyField} />
				) : (
					fields.map((field) => (
						<MenuSub key={field.key}>
							<MenuSubTrigger className={cn("group/sub", itemClassName)}>
								<CaretLeftIcon className="text-muted-foreground in-sheet:group-data-open/sub:block hidden" />
								{field.icon}
								<span className="flex-1">{field.label}</span>
								<CaretRightIcon className="text-muted-foreground in-sheet:group-data-open/sub:hidden" />
							</MenuSubTrigger>
							<MenuSubContent sideOffset={4} className={cn(popupClassName, subSheetClassName)}>
								<FilterOptions field={field} />
							</MenuSubContent>
						</MenuSub>
					))
				)}
			</MenuContent>
		</Menu>
	);
}

export { FilterMenu };
