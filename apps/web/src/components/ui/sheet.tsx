import { XIcon } from "@phosphor-icons/react";
import { DrawerBackdrop, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@ui-sdk/react/drawer";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { modalBackdropBase } from "./surfaces";
import type { WithClassName } from "./surfaces";

const sheetVariants = {
	panel:
		"bg-background pt-safe-6 pb-safe-6 h-full w-3/4 px-6 shadow-lg data-[side=left]:border-r data-[side=right]:border-l sm:max-w-sm",
	screen: "pt-safe-6 pb-safe-6 flex h-dvh w-full flex-col bg-white px-6",
} as const;

function SheetContent({
	className,
	children,
	variant = "panel",
	showCloseButton = true,
	...props
}: WithClassName<ComponentProps<typeof DrawerContent>> & {
	children?: ReactNode;
	variant?: keyof typeof sheetVariants;
	showCloseButton?: boolean;
}) {
	return (
		<>
			<DrawerBackdrop className={modalBackdropBase} />
			<DrawerContent
				className={cn("gap-4 overflow-y-auto overscroll-contain", sheetVariants[variant], className)}
				{...props}
			>
				{children}
				{showCloseButton && (
					<DrawerClose className="text-muted-foreground hover:bg-primary-1000/7 hover:text-foreground focus-visible:ring-ring/50 absolute top-[max(0.75rem,env(safe-area-inset-top,0px))] right-3 inline-flex size-8 items-center justify-center rounded-lg transition-[color,background-color,transform] duration-150 ease-(--ease-out) focus-visible:ring-[3px] focus-visible:outline-hidden active:scale-95 disabled:pointer-events-none pointer-coarse:before:absolute pointer-coarse:before:-inset-1.5 pointer-coarse:before:content-['']">
						<XIcon className="size-4" />
						<span className="sr-only">Tutup</span>
					</DrawerClose>
				)}
			</DrawerContent>
		</>
	);
}

function SheetHeader({ className, ...props }: ComponentProps<"div">) {
	return <div className={cn("flex flex-col space-y-2 text-center sm:text-left", className)} {...props} />;
}

function SheetTitle({ className, ...props }: WithClassName<ComponentProps<typeof DrawerTitle>>) {
	return (
		<DrawerTitle
			className={cn("text-foreground min-w-0 text-lg font-semibold wrap-break-word", className)}
			{...props}
		/>
	);
}

function SheetDescription({ className, ...props }: WithClassName<ComponentProps<typeof DrawerDescription>>) {
	return <DrawerDescription className={cn("text-muted-foreground text-sm", className)} {...props} />;
}

export { SheetContent, SheetDescription, SheetHeader, SheetTitle };
export { Drawer as Sheet } from "@ui-sdk/react/drawer";
