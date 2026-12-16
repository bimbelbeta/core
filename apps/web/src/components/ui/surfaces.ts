export type WithClassName<T> = Omit<T, "className"> & { className?: string };

export const popupSurface =
	"bg-popover text-popover-foreground origin-(--transform-origin) rounded-md border shadow-md outline-hidden transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";

export const modalBackdrop =
	"bg-primary-1000/30 fixed inset-0 backdrop-blur-[4px] transition-opacity duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none";

export const modalSurface =
	"bg-background ring-primary-1000/12 group/dialog fixed inset-0 m-auto flex h-fit max-h-[85dvh] w-full max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-[20px] p-1.5 shadow-[0_24px_48px_-14px_rgba(13,55,93,0.28)] ring-1 outline-none transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none";

export const modalHeaderSurface =
	"flex shrink-0 flex-col gap-0.5 px-3 pt-2 pb-2.5 text-left group-data-[has-close]/dialog:pr-10";

export const modalBodySurface =
	"bg-card border-primary-1000/10 flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-[14px] border p-4 sm:p-5";

export const modalFooterSurface =
	"flex shrink-0 flex-col-reverse gap-2 px-1.5 pt-2.5 pb-1 sm:flex-row sm:items-center sm:justify-end";
