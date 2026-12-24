import { CaretRightIcon, CheckIcon, FunnelSimpleIcon, XIcon } from "@phosphor-icons/react";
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
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";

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
const itemClassName =
	"data-highlighted:bg-accent data-highlighted:text-accent-foreground flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 in-sheet:py-3 text-sm outline-hidden select-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

function emptyValueOf(field: FilterField) {
	return field.emptyValue ?? "all";
}

function FilterMenu({ fields }: { fields: FilterField[] }) {
	const activeFields = fields.filter((field) => field.value !== emptyValueOf(field));

	return (
		<div data-slot="filter-menu" className="flex flex-wrap items-center gap-2">
			{activeFields.map((field) => (
				<span
					key={field.key}
					className="border-input inline-flex h-8 items-center gap-1.5 rounded-md border bg-white pr-1 pl-2.5 text-sm"
				>
					<span className="text-muted-foreground">{field.label}</span>
					{field.options.find((option) => option.value === field.value)?.label ?? field.value}
					<button
						type="button"
						aria-label={`Hapus filter ${field.label}`}
						onClick={() => field.onValueChange(emptyValueOf(field))}
						className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-sm p-1"
					>
						<XIcon className="size-3.5" />
					</button>
				</span>
			))}
			<Menu presentation="auto">
				<MenuTrigger
					className={cn(buttonVariants({ variant: "outline", size: "xs" }), "border-input bg-white font-normal")}
				>
					<FunnelSimpleIcon />
					Filter
					{activeFields.length > 0 && <span className="text-muted-foreground">{activeFields.length}</span>}
				</MenuTrigger>
				<MenuContent align="end" sideOffset={4} className={popupClassName}>
					{fields.map((field) => (
						<MenuSub key={field.key}>
							<MenuSubTrigger className={itemClassName}>
								{field.icon}
								<span className="flex-1">{field.label}</span>
								<CaretRightIcon className="text-muted-foreground" />
							</MenuSubTrigger>
							<MenuSubContent sideOffset={4} className={popupClassName}>
								{field.options.map((option) => (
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
								))}
							</MenuSubContent>
						</MenuSub>
					))}
				</MenuContent>
			</Menu>
		</div>
	);
}

export { FilterMenu };
