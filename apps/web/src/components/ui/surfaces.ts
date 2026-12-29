export type WithClassName<T> = Omit<T, "className"> & { className?: string };

/** Popups with `presentation="auto"` turn into a bottom sheet on phones, where ui-sdk animates them itself. */
export const popupSurface = [
	"bg-popover text-popover-foreground border shadow-md outline-hidden",
	"not-sheet:origin-(--transform-origin) not-sheet:rounded-md not-sheet:transition-[opacity,scale] not-sheet:duration-150 not-sheet:ease-(--ease-out) not-sheet:data-ending-style:pointer-events-none not-sheet:data-ending-style:scale-95 not-sheet:data-ending-style:opacity-0 not-sheet:data-starting-style:scale-95 not-sheet:data-starting-style:opacity-0 not-sheet:motion-reduce:transition-none",
	"sheet:pb-safe-6 sheet:max-h-[min(var(--available-height),85dvh)] sheet:w-full sheet:overflow-y-auto sheet:overscroll-contain sheet:rounded-t-2xl sheet:border-x-0 sheet:border-b-0 sheet:px-3 sheet:pt-3 sheet:shadow-[0_6rem_0_var(--popover)]",
	"sheet:before:bg-border sheet:before:mx-auto sheet:before:mb-3 sheet:before:block sheet:before:h-1 sheet:before:w-10 sheet:before:shrink-0 sheet:before:rounded-full",
].join(" ");

/** Backdrop without CSS transitions, for WAAPI-driven sheets and instant keyboard-triggered command dialogs. */
export const modalBackdropBase =
	"bg-primary-1000/30 fixed inset-0 backdrop-blur-[4px] data-ending-style:pointer-events-none";

export const modalBackdrop = `${modalBackdropBase} transition-opacity duration-200 ease-(--ease-out) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none`;

/** The 20px corner minus the 6px frame leaves the 14px corner of `modalBodySurface`, so the two curves run parallel. */
export const modalSurfaceBase =
	"bg-background ring-primary-1000/12 group/dialog fixed inset-0 m-auto flex h-fit max-h-[85dvh] w-full max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl p-1.5 shadow-[0_24px_48px_-14px_rgba(13,55,93,0.28)] ring-1 outline-none";

export const modalSurface = `${modalSurfaceBase} transition-[opacity,scale] duration-200 ease-(--ease-out) data-ending-style:pointer-events-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none`;

export const modalHeaderSurface =
	"flex min-w-0 shrink-0 flex-col gap-0.5 px-3 pt-2 pb-2.5 text-left group-data-[has-close]/dialog:pr-10";

/** flex-basis: 0% (flex-1) collapses inside h-fit dialogs in WebKit 17 and 18. */
export const modalBodySurface =
	"bg-card border-primary-1000/10 flex min-h-0 flex-auto flex-col gap-4 overflow-y-auto overscroll-contain rounded-xl border p-4 sm:p-5";

/** For content that brings its own cards, so they are not nested in another one. */
export const modalBodyPlainSurface =
	"flex min-h-0 flex-auto flex-col gap-5 overflow-y-auto overscroll-contain rounded-xl";

export const modalFormSurface = "flex min-h-0 flex-auto flex-col";

export const modalFooterSurface = [
	"flex shrink-0 flex-col-reverse gap-2 px-1.5 pt-2.5 pb-1 sm:flex-row sm:items-center sm:justify-end",
	"*:data-[slot=action-error]:px-1.5 max-sm:*:data-[slot=action-error]:order-last sm:*:data-[slot=action-error]:order-first sm:*:data-[slot=action-error]:mr-auto",
].join(" ");

/** A control that sits inside the search bar, separated from its neighbour by a line. */
export const searchSegment =
	"hover:bg-muted focus-visible:ring-ring/50 data-popup-open:bg-muted flex h-full shrink-0 cursor-(--cursor-interactive) items-center gap-2 border-0 border-l bg-transparent px-3 text-sm whitespace-nowrap transition-colors duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] focus-visible:ring-inset disabled:pointer-events-none";
