import {
	CheckCircleIcon,
	CircleNotchIcon,
	InfoIcon,
	WarningOctagonIcon,
	XCircleIcon,
	XIcon,
} from "@phosphor-icons/react";
import {
	Toast as ToastPrimitive,
	ToastAction,
	ToastClose,
	ToastDescription,
	ToastRegion,
	ToastTitle,
} from "@ui-sdk/react/toast";
import { useEffect } from "react";

export { toast } from "@ui-sdk/react/toast";

const stackClassName = [
	"[--y:calc(var(--toast-index)*-10px)] absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] h-(--toast-height) overflow-hidden select-none",
	"translate-x-(--toast-swipe-x,0px) translate-y-[calc(var(--y)+var(--toast-swipe-y,0px))] scale-[calc(1-var(--toast-index)*0.05)]",
	"transition-[translate,scale,opacity,height] duration-400 ease-(--ease-out) motion-reduce:transition-opacity",
	"not-data-front:not-data-expanded:h-(--toast-front-height)",
	"data-expanded:scale-100 data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*10px))]",
	"data-starting-style:transition-none data-starting-style:data-front:[--y:100%] data-swiping:transition-none",
	"data-ending-style:pointer-events-none data-ending-style:opacity-0 data-starting-style:not-data-front:opacity-0",
].join(" ");

const typeClassName = [
	"bg-popover text-popover-foreground border-border",
	"data-[type=success]:border-green-200 data-[type=success]:bg-green-50 data-[type=success]:text-green-800",
	"data-[type=error]:border-red-200 data-[type=error]:bg-red-50 data-[type=error]:text-red-800",
	"data-[type=warning]:border-yellow-200 data-[type=warning]:bg-yellow-50 data-[type=warning]:text-yellow-800",
	"data-[type=info]:border-primary-200 data-[type=info]:bg-primary-100 data-[type=info]:text-primary-800",
].join(" ");

function Toaster({ onReady }: { onReady?: () => void | (() => void) }) {
	useEffect(() => onReady?.(), [onReady]);

	return (
		<ToastRegion
			side="bottom"
			align="end"
			aria-label="Notifikasi"
			className="bottom-safe-4 fixed right-4 h-(--toast-front-height) w-[min(356px,calc(100vw-2rem))] data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*10px)]"
		>
			{() => (
				<ToastPrimitive
					className={`${stackClassName} ${typeClassName} flex items-start gap-2 rounded-md border p-4 text-sm shadow-lg`}
				>
					<span className="mt-0.5 shrink-0 empty:hidden [&>svg]:size-4">
						<CheckCircleIcon className="hidden [[data-type=success]_&]:block" />
						<InfoIcon className="hidden [[data-type=info]_&]:block" />
						<WarningOctagonIcon className="hidden [[data-type=warning]_&]:block" />
						<XCircleIcon className="hidden [[data-type=error]_&]:block" />
						<CircleNotchIcon className="hidden animate-spin [[data-type=loading]_&]:block" />
					</span>
					<div className="flex min-w-0 flex-1 flex-col gap-0.5">
						<ToastTitle className="font-medium wrap-break-word" />
						<ToastDescription className="wrap-break-word opacity-80" />
					</div>
					<ToastAction className="bg-foreground text-background shrink-0 rounded-sm px-2 py-1 text-xs font-medium empty:hidden" />
					<ToastClose
						aria-label="Tutup"
						className="focus-visible:ring-ring/50 relative -m-1.5 shrink-0 rounded-md p-1.5 opacity-60 transition-[opacity,transform] duration-150 ease-(--ease-out) hover:opacity-100 focus-visible:ring-[3px] focus-visible:outline-none active:scale-95 pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']"
					>
						<XIcon className="size-3.5" />
					</ToastClose>
				</ToastPrimitive>
			)}
		</ToastRegion>
	);
}

export { Toaster };
