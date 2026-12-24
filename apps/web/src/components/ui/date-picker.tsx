import { CalendarBlankIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { toISODate } from "@ui-sdk/react/date";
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
import { TimeInput } from "@ui-sdk/react/time-input";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { localDateFromISO } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";

export { addDays, addMonths, todayDate, toISODate } from "@ui-sdk/react/date";

type PickerProps = Omit<
	ComponentProps<typeof DatePickerPrimitive>,
	"mode" | "value" | "defaultValue" | "onValueChange" | "children" | "className"
> & { id?: string; className?: string };

const fieldClassName =
	"border-input focus-within:border-ring focus-within:ring-ring/50 data-invalid:border-destructive data-invalid:ring-destructive/20 flex h-9 w-full min-w-0 items-center gap-1 rounded-md border bg-white pr-1 pl-3 text-sm transition-[color,box-shadow] focus-within:ring-[3px] data-disabled:opacity-50";
const inputClassName = "placeholder:text-muted-foreground w-full min-w-0 flex-1 bg-transparent outline-none";
const navClassName = cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "data-disabled:opacity-50");
const dayClassName = cn(
	"hover:bg-muted focus-visible:ring-ring/50 size-8 cursor-(--cursor-interactive) rounded-md text-center align-middle text-sm outline-none focus-visible:ring-[3px]",
	"data-outside:text-muted-foreground data-today:text-primary data-today:font-semibold",
	"not-data-range-middle:data-selected:bg-primary not-data-range-middle:data-selected:hover:bg-primary/90 not-data-range-middle:data-selected:text-white",
	"data-range-end:not-data-range-start:rounded-l-none data-range-start:not-data-range-end:rounded-r-none",
	"data-range-middle:bg-primary/10 data-range-middle:hover:bg-primary/20 data-range-middle:rounded-none data-range-middle:first:rounded-l-md data-range-middle:last:rounded-r-md",
	"data-disabled:text-muted-foreground/50 data-disabled:pointer-events-none data-unavailable:line-through",
);

function MonthGrid({ offset }: { offset?: number }) {
	return (
		<CalendarGrid offset={offset} className="in-sheet:w-full border-separate border-spacing-x-0 border-spacing-y-0.5">
			<CalendarWeekdays className="text-muted-foreground text-xs font-normal">
				{(index) => <CalendarWeekday index={index} className="size-8 font-normal" />}
			</CalendarWeekdays>
			<CalendarWeeks>{(cell) => <CalendarDay value={cell.date} className={dayClassName} />}</CalendarWeeks>
		</CalendarGrid>
	);
}

function PickerContent({ months }: { months: number }) {
	return (
		<DatePickerContent align="end" sideOffset={8} className={cn(popupSurface, "p-3")}>
			<div className="mb-2 flex items-center justify-between gap-2">
				<CalendarPrevious aria-label="Bulan sebelumnya" className={navClassName}>
					<CaretLeftIcon />
				</CalendarPrevious>
				<CalendarHeading className="text-sm font-medium" />
				<CalendarNext aria-label="Bulan berikutnya" className={navClassName}>
					<CaretRightIcon />
				</CalendarNext>
			</div>
			<div className="flex flex-col gap-4 md:flex-row md:items-start">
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
			presentation="auto"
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
			presentation="auto"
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

const END_OF_DAY = "23:59";

/** For deadlines: a picked date lasts until the end of that day unless a time is set. */
function DateTimePicker({
	value,
	onValueChange,
	disabled,
	...props
}: PickerProps & {
	placeholder?: string;
	value: Date | null;
	onValueChange: (value: Date | null) => void;
}) {
	const date = (value && toISODate(value)) ?? null;
	const time = value && value.toTimeString().slice(0, 5);

	const change = (nextDate: string | null, nextTime: string) => {
		if (!nextDate) return onValueChange(null);
		const next = localDateFromISO(nextDate);
		const [hours = 0, minutes = 0] = nextTime.split(":").map(Number);
		next.setHours(hours, minutes);
		onValueChange(next);
	};

	return (
		<div className="flex gap-2">
			<DatePicker
				placeholder="Pilih tanggal"
				{...props}
				disabled={disabled}
				value={date}
				onValueChange={(nextDate) => change(nextDate, time ?? END_OF_DAY)}
			/>
			<TimeInput
				aria-label="Jam"
				locale="id-ID"
				hourCycle={24}
				value={time}
				onValueChange={(nextTime) => nextTime && change(date, nextTime)}
				disabled={disabled || !value}
				className={cn(
					fieldClassName,
					"[&_input:focus]:bg-primary/10 w-20 shrink-0 justify-center gap-0.5 px-2 tabular-nums [&_input]:w-[2ch] [&_input]:text-center [&_input]:outline-none [&_input:focus]:rounded-xs",
				)}
			/>
		</div>
	);
}

export { DatePicker, DateRangePicker, DateTimePicker };
