import { CalendarBlankIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import {
	CalendarDay,
	CalendarGrid,
	CalendarHeading,
	CalendarNext,
	CalendarPrevious,
	CalendarWeekday,
	CalendarWeekdays,
	CalendarWeeks,
	DatePicker as DatePickerPrimitive,
	DatePickerContent,
	DatePickerInput,
	DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export { addDays, addMonths, todayDate, toISODate } from "@ui-sdk/react/date";

type PickerProps = Omit<
	React.ComponentProps<typeof DatePickerPrimitive>,
	"mode" | "value" | "defaultValue" | "onValueChange" | "children" | "className"
> & { id?: string; className?: string };

const fieldClassName =
	"border-input focus-within:border-ring focus-within:ring-ring/50 data-invalid:border-destructive data-invalid:ring-destructive/20 flex h-9 w-full min-w-0 items-center gap-1 rounded-md border bg-white pr-1 pl-3 text-sm transition-[color,box-shadow] focus-within:ring-[3px] data-disabled:opacity-50";
const inputClassName = "placeholder:text-muted-foreground w-full min-w-0 flex-1 bg-transparent outline-none";
const navClassName = cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "data-disabled:opacity-50");
const dayClassName = cn(
	"hover:bg-muted focus-visible:ring-ring/50 size-8 cursor-pointer rounded-md text-center align-middle text-sm outline-none focus-visible:ring-[3px]",
	"data-outside:text-muted-foreground data-today:text-primary data-today:font-semibold",
	"data-selected:bg-primary data-selected:hover:bg-primary/90 data-selected:text-white",
	"data-range-middle:bg-primary/10 data-range-middle:text-foreground data-range-middle:rounded-none",
	"data-preview:bg-primary/10 data-disabled:text-muted-foreground/50 data-disabled:pointer-events-none data-unavailable:line-through",
);

function MonthGrid({ offset }: { offset?: number }) {
	return (
		<CalendarGrid offset={offset} className="border-collapse">
			<CalendarWeekdays className="text-muted-foreground text-xs font-normal">
				{(index) => <CalendarWeekday index={index} className="size-8 font-normal" />}
			</CalendarWeekdays>
			<CalendarWeeks>{(cell) => <CalendarDay value={cell.date} className={dayClassName} />}</CalendarWeeks>
		</CalendarGrid>
	);
}

function PickerContent({ months }: { months: number }) {
	return (
		<DatePickerContent
			align="end"
			sideOffset={8}
			className="bg-popover text-popover-foreground origin-(--transform-origin) rounded-md border p-3 shadow-md transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
		>
			<div className="mb-2 flex items-center justify-between gap-2">
				<CalendarPrevious aria-label="Bulan sebelumnya" className={navClassName}>
					<CaretLeftIcon />
				</CalendarPrevious>
				<CalendarHeading className="text-sm font-medium" />
				<CalendarNext aria-label="Bulan berikutnya" className={navClassName}>
					<CaretRightIcon />
				</CalendarNext>
			</div>
			<div className="flex flex-col gap-4 md:flex-row">
				{Array.from({ length: months }, (_, offset) => (
					<MonthGrid key={offset} offset={offset} />
				))}
			</div>
		</DatePickerContent>
	);
}

function PickerTrigger() {
	return (
		<DatePickerTrigger aria-label="Buka kalender" className={buttonVariants({ variant: "ghost", size: "icon-xs" })}>
			<CalendarBlankIcon />
		</DatePickerTrigger>
	);
}

function DatePicker({
	id,
	value,
	onValueChange,
	placeholder,
	className,
	...props
}: PickerProps & {
	value: string | null;
	onValueChange: (value: string | null) => void;
	placeholder?: string;
}) {
	return (
		<DatePickerPrimitive
			locale="id-ID"
			{...props}
			value={value}
			onValueChange={(next) => onValueChange(typeof next === "string" ? next : null)}
			className={cn(fieldClassName, className)}
		>
			<DatePickerInput id={id} placeholder={placeholder} className={inputClassName} />
			<PickerTrigger />
			<PickerContent months={1} />
		</DatePickerPrimitive>
	);
}

function DateRangePicker({
	id,
	value,
	onValueChange,
	className,
	...props
}: PickerProps & {
	value: [string, string] | null;
	onValueChange: (value: [string, string] | null) => void;
}) {
	return (
		<DatePickerPrimitive
			locale="id-ID"
			months={2}
			pageBy="page"
			{...props}
			mode="range"
			value={value}
			onValueChange={(next) => onValueChange(Array.isArray(next) ? next : null)}
			className={cn(fieldClassName, className)}
		>
			<DatePickerInput id={id} aria-label="Tanggal mulai" placeholder="Mulai" className={inputClassName} />
			<span className="text-muted-foreground">–</span>
			<DatePickerInput end aria-label="Tanggal selesai" placeholder="Selesai" className={inputClassName} />
			<PickerTrigger />
			<PickerContent months={2} />
		</DatePickerPrimitive>
	);
}

export { DatePicker, DateRangePicker };
