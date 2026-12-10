export type WithClassName<T> = Omit<T, "className"> & { className?: string };

export const popupSurface =
	"bg-popover text-popover-foreground origin-(--transform-origin) rounded-md border shadow-md outline-hidden transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";

export const modalBackdrop =
	"fixed inset-0 bg-black/50 transition-opacity duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none";

export const modalSurface =
	"bg-background fixed inset-0 m-auto grid h-fit max-h-[85dvh] w-full max-w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-lg border shadow-lg outline-none transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";
