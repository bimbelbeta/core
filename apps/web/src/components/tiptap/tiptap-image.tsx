import {
	ArrowClockwiseIcon,
	ImageBrokenIcon,
	MagnifyingGlassMinusIcon,
	MagnifyingGlassPlusIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useBlocker } from "@tanstack/react-router";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ImageViewerStatusContext } from "./image-viewer-status";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_ZOOM = 2;
const DOUBLE_TAP_MS = 300;
const VIEWPORT_PADDING = 32;
const DRAG_THRESHOLD_PX = 4;
const KEYBOARD_PAN_STEP = 64;
const WHEEL_ZOOM_SENSITIVITY = 0.002;

const viewerControlClass =
	"relative text-neutral-100 hover:bg-neutral-100/15 hover:text-neutral-100 focus-visible:border-neutral-100/60 focus-visible:ring-neutral-100/70 disabled:text-neutral-100/40 after:absolute after:-inset-0.5 after:content-['']";

function parsePositiveDimension(value: unknown) {
	const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
	return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
}

interface TiptapImageProps {
	attrs: Record<string, unknown>;
	className?: string;
	zoomable?: boolean;
	/** Shown under the error message when the image fails to load. */
	errorDetail?: ReactNode;
	errorAction?: ReactNode;
}

interface Size {
	width: number;
	height: number;
}

interface ZoomAnchor {
	relX: number;
	relY: number;
	focalX: number;
	focalY: number;
}

interface PinchState {
	startDistance: number;
	startZoom: number;
}

interface DragState {
	pointerId: number;
	startX: number;
	startY: number;
	startScrollLeft: number;
	startScrollTop: number;
	moved: boolean;
}

function clampZoom(value: number) {
	return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function getTouchDistance(first: Touch, second: Touch) {
	return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
}

function getTouchMidpoint(first: Touch, second: Touch) {
	return {
		clientX: (first.clientX + second.clientX) / 2,
		clientY: (first.clientY + second.clientY) / 2,
	};
}

export function TiptapImage({ attrs, className, zoomable = false, errorDetail, errorAction }: TiptapImageProps) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	const [retryKey, setRetryKey] = useState(0);
	const [isViewerOpen, setIsViewerOpen] = useState(false);

	const src = typeof attrs.src === "string" ? attrs.src : "";
	const alt = typeof attrs.alt === "string" ? attrs.alt : "";
	const title = typeof attrs.title === "string" ? attrs.title : undefined;
	const width = parsePositiveDimension(attrs.width);
	const height = parsePositiveDimension(attrs.height);

	if (src && failedSrc !== src) {
		const image = (
			<img
				key={retryKey}
				src={src}
				alt={alt}
				title={title}
				width={width}
				height={height}
				referrerPolicy="no-referrer"
				onError={() => setFailedSrc(src)}
				className={cn(
					"h-auto max-w-full rounded-lg",
					zoomable && "outline-ring m-0! block -outline-offset-2 group-focus-visible/zoom:outline-2",
					className,
				)}
			/>
		);

		if (!zoomable) return image;

		const trimmedAlt = alt.trim();
		const triggerLabel = trimmedAlt ? `Perbesar gambar: ${trimmedAlt}` : "Perbesar gambar";
		const dialogTitle = trimmedAlt ? `Pratinjau gambar: ${trimmedAlt}` : "Pratinjau gambar";

		return (
			<Dialog open={isViewerOpen} onOpenChange={setIsViewerOpen}>
				<DialogTrigger
					render={
						<button
							type="button"
							aria-label={triggerLabel}
							className="group/zoom flex w-fit max-w-full cursor-zoom-in flex-col items-end gap-1 rounded-lg border-0 bg-transparent p-0 text-left transition-opacity duration-150 ease-(--ease-out) outline-none active:opacity-85 motion-reduce:transition-none"
						/>
					}
				>
					{image}
					{/* Below the image, because anything on top of a question image can hide a label. */}
					<MagnifyingGlassPlusIcon aria-hidden="true" className="text-muted-foreground size-5" />
				</DialogTrigger>
				<DialogContent
					data-image-viewer=""
					showCloseButton={false}
					className="bg-primary-1000/90 fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none flex-col overflow-hidden rounded-none border-0 p-0 whitespace-normal shadow-none ring-0 data-ending-style:scale-100 data-starting-style:scale-100 sm:max-w-none"
				>
					<DialogTitle className="sr-only">{dialogTitle}</DialogTitle>
					<ImageViewerBody src={src} alt={alt} title={title} onClose={() => setIsViewerOpen(false)} />
				</DialogContent>
			</Dialog>
		);
	}

	return (
		<div
			role="alert"
			className="border-destructive/40 bg-destructive/5 flex min-w-0 flex-col gap-2 rounded-lg border p-3 text-xs"
		>
			<div className="text-destructive flex items-center gap-1.5 font-medium">
				<ImageBrokenIcon className="size-4 shrink-0" />
				<span>Gambar gagal dimuat</span>
			</div>
			{errorDetail}
			<div className="flex flex-wrap items-center gap-2">
				{src && (
					<Button
						type="button"
						size="xs"
						variant="outline"
						onClick={() => {
							setFailedSrc(null);
							setRetryKey((current) => current + 1);
						}}
					>
						<ArrowClockwiseIcon />
						Muat ulang
					</Button>
				)}
				{errorAction}
			</div>
		</div>
	);
}

function ImageViewerBody({
	src,
	alt,
	title,
	onClose,
}: {
	src: string;
	alt: string;
	title?: string;
	onClose: () => void;
}) {
	const status = useContext(ImageViewerStatusContext);
	const [zoom, setZoom] = useState(MIN_ZOOM);
	const [viewportSize, setViewportSize] = useState<Size>({ width: 0, height: 0 });
	const [naturalSize, setNaturalSize] = useState<Size | null>(null);

	const rootRef = useRef<HTMLDivElement>(null);
	const toolbarRef = useRef<HTMLDivElement>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	const imageRef = useRef<HTMLImageElement>(null);
	const zoomRef = useRef(MIN_ZOOM);
	const anchorRef = useRef<ZoomAnchor | null>(null);
	const pinchRef = useRef<PinchState | null>(null);
	const dragRef = useRef<DragState | null>(null);
	const suppressClickRef = useRef(false);
	const lastTapRef = useRef(-DOUBLE_TAP_MS);

	// The phone's Back action closes the image, like any full-screen photo, instead of leaving the exam.
	useBlocker({
		shouldBlockFn: ({ action }) => {
			if (action !== "BACK") return false;
			onClose();
			return true;
		},
		enableBeforeUnload: false,
	});

	const applyZoom = useCallback((rawNextZoom: number, focalClientX?: number, focalClientY?: number) => {
		const nextZoom = clampZoom(rawNextZoom);
		if (nextZoom === zoomRef.current) return;

		const scrollEl = scrollRef.current;
		const imageEl = imageRef.current;
		if (scrollEl && imageEl) {
			const containerRect = scrollEl.getBoundingClientRect();
			const imageRect = imageEl.getBoundingClientRect();
			const focalX = focalClientX ?? containerRect.left + containerRect.width / 2;
			const focalY = focalClientY ?? containerRect.top + containerRect.height / 2;
			anchorRef.current = {
				relX: imageRect.width > 0 ? (focalX - imageRect.left) / imageRect.width : 0.5,
				relY: imageRect.height > 0 ? (focalY - imageRect.top) / imageRect.height : 0.5,
				focalX,
				focalY,
			};
		}

		zoomRef.current = nextZoom;
		setZoom(nextZoom);
	}, []);

	const resetZoom = useCallback(() => {
		anchorRef.current = null;
		zoomRef.current = MIN_ZOOM;
		setZoom(MIN_ZOOM);
		const scrollEl = scrollRef.current;
		if (scrollEl) {
			scrollEl.scrollLeft = 0;
			scrollEl.scrollTop = 0;
		}
	}, []);

	useLayoutEffect(() => {
		const anchor = anchorRef.current;
		anchorRef.current = null;
		const scrollEl = scrollRef.current;
		const imageEl = imageRef.current;
		if (!anchor || !scrollEl || !imageEl) return;

		const nextRect = imageEl.getBoundingClientRect();
		scrollEl.scrollLeft += nextRect.left + anchor.relX * nextRect.width - anchor.focalX;
		scrollEl.scrollTop += nextRect.top + anchor.relY * nextRect.height - anchor.focalY;
	}, [zoom]);

	useEffect(() => {
		const scrollEl = scrollRef.current;
		const imageEl = imageRef.current;
		if (!scrollEl) return;

		const updateViewportSize = () => {
			setViewportSize({ width: scrollEl.clientWidth, height: scrollEl.clientHeight });
		};
		updateViewportSize();

		const observer = new ResizeObserver(updateViewportSize);
		observer.observe(scrollEl);

		if (imageEl?.complete && imageEl.naturalWidth > 0 && imageEl.naturalHeight > 0) {
			setNaturalSize({ width: imageEl.naturalWidth, height: imageEl.naturalHeight });
		}

		const handleTouchStart = (event: TouchEvent) => {
			if (event.touches.length === 1) {
				suppressClickRef.current = false;
				return;
			}
			if (event.touches.length !== 2) return;
			const [first, second] = event.touches;
			if (!first || !second) return;
			pinchRef.current = {
				startDistance: getTouchDistance(first, second),
				startZoom: zoomRef.current,
			};
			suppressClickRef.current = true;
		};

		const handleTouchMove = (event: TouchEvent) => {
			const pinch = pinchRef.current;
			if (!pinch || event.touches.length !== 2) return;
			const [first, second] = event.touches;
			if (!first || !second || pinch.startDistance <= 0) return;

			event.preventDefault();
			const distance = getTouchDistance(first, second);
			const midpoint = getTouchMidpoint(first, second);
			applyZoom(pinch.startZoom * (distance / pinch.startDistance), midpoint.clientX, midpoint.clientY);
		};

		const handleTouchEnd = (event: TouchEvent) => {
			if (event.touches.length < 2) {
				pinchRef.current = null;
			}
		};

		const handleWheel = (event: WheelEvent) => {
			if (!event.ctrlKey && !event.metaKey) return;
			event.preventDefault();
			const delta = -event.deltaY * WHEEL_ZOOM_SENSITIVITY * zoomRef.current;
			applyZoom(zoomRef.current + delta, event.clientX, event.clientY);
		};

		const closestDialog = rootRef.current?.closest('[data-slot="dialog-content"]');
		const dialogEl = closestDialog instanceof HTMLElement ? closestDialog : rootRef.current;

		const handleKeyDown = (event: KeyboardEvent) => {
			switch (event.key) {
				case "+":
				case "=":
					event.preventDefault();
					applyZoom(zoomRef.current + ZOOM_STEP);
					break;
				case "-":
				case "_":
					event.preventDefault();
					applyZoom(zoomRef.current - ZOOM_STEP);
					break;
				case "0":
					event.preventDefault();
					resetZoom();
					break;
				case "ArrowUp":
					if (zoomRef.current > MIN_ZOOM) {
						event.preventDefault();
						scrollEl.scrollTop -= KEYBOARD_PAN_STEP;
					}
					break;
				case "ArrowDown":
					if (zoomRef.current > MIN_ZOOM) {
						event.preventDefault();
						scrollEl.scrollTop += KEYBOARD_PAN_STEP;
					}
					break;
				case "ArrowLeft":
					if (zoomRef.current > MIN_ZOOM) {
						event.preventDefault();
						scrollEl.scrollLeft -= KEYBOARD_PAN_STEP;
					}
					break;
				case "ArrowRight":
					if (zoomRef.current > MIN_ZOOM) {
						event.preventDefault();
						scrollEl.scrollLeft += KEYBOARD_PAN_STEP;
					}
					break;
			}
		};

		scrollEl.addEventListener("touchstart", handleTouchStart, { passive: true });
		scrollEl.addEventListener("touchmove", handleTouchMove, { passive: false });
		scrollEl.addEventListener("touchend", handleTouchEnd, { passive: true });
		scrollEl.addEventListener("touchcancel", handleTouchEnd, { passive: true });
		scrollEl.addEventListener("wheel", handleWheel, { passive: false });
		dialogEl?.addEventListener("keydown", handleKeyDown);

		return () => {
			observer.disconnect();
			scrollEl.removeEventListener("touchstart", handleTouchStart);
			scrollEl.removeEventListener("touchmove", handleTouchMove);
			scrollEl.removeEventListener("touchend", handleTouchEnd);
			scrollEl.removeEventListener("touchcancel", handleTouchEnd);
			scrollEl.removeEventListener("wheel", handleWheel);
			dialogEl?.removeEventListener("keydown", handleKeyDown);
		};
	}, [applyZoom, resetZoom]);

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (event.pointerType === "mouse") {
			suppressClickRef.current = false;
		}
		if (event.pointerType !== "mouse" || event.button !== 0 || zoomRef.current <= MIN_ZOOM) return;

		const scrollEl = scrollRef.current;
		if (!scrollEl) return;

		dragRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			startScrollLeft: scrollEl.scrollLeft,
			startScrollTop: scrollEl.scrollTop,
			moved: false,
		};
		scrollEl.setPointerCapture(event.pointerId);
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const scrollEl = scrollRef.current;
		if (!drag || !scrollEl || drag.pointerId !== event.pointerId) return;

		const deltaX = event.clientX - drag.startX;
		const deltaY = event.clientY - drag.startY;
		if (!drag.moved && Math.hypot(deltaX, deltaY) > DRAG_THRESHOLD_PX) {
			drag.moved = true;
			suppressClickRef.current = true;
		}
		if (drag.moved) {
			scrollEl.scrollLeft = drag.startScrollLeft - deltaX;
			scrollEl.scrollTop = drag.startScrollTop - deltaY;
		}
	};

	const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const scrollEl = scrollRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;

		if (scrollEl?.hasPointerCapture(event.pointerId)) {
			scrollEl.releasePointerCapture(event.pointerId);
		}
		dragRef.current = null;
	};

	const handleClick = (event: MouseEvent<HTMLDivElement>) => {
		if (suppressClickRef.current) {
			suppressClickRef.current = false;
			return;
		}
		// Not `event.target`: a captured pointer reports the scroll area even when the click is on the image.
		const imageRect = imageRef.current?.getBoundingClientRect();
		const isInScrollArea = event.target instanceof Node && scrollRef.current?.contains(event.target);
		if (
			isInScrollArea &&
			imageRect &&
			event.clientX >= imageRect.left &&
			event.clientX <= imageRect.right &&
			event.clientY >= imageRect.top &&
			event.clientY <= imageRect.bottom
		) {
			const isDoubleTap = event.timeStamp - lastTapRef.current < DOUBLE_TAP_MS;
			lastTapRef.current = isDoubleTap ? -DOUBLE_TAP_MS : event.timeStamp;
			if (!isDoubleTap) return;
			if (zoomRef.current > MIN_ZOOM) resetZoom();
			else applyZoom(DOUBLE_TAP_ZOOM, event.clientX, event.clientY);
			return;
		}
		if (
			event.target === event.currentTarget ||
			event.target === scrollRef.current ||
			event.target === toolbarRef.current
		) {
			onClose();
		}
	};

	const availableWidth = Math.max(viewportSize.width - VIEWPORT_PADDING, 1);
	const availableHeight = Math.max(viewportSize.height - VIEWPORT_PADDING, 1);
	const hasSizes = naturalSize !== null && viewportSize.width > 0 && viewportSize.height > 0;
	const fitRatio = hasSizes ? Math.min(availableWidth / naturalSize.width, availableHeight / naturalSize.height) : 1;
	const displayWidth = hasSizes ? naturalSize.width * fitRatio * zoom : undefined;
	const displayHeight = hasSizes ? naturalSize.height * fitRatio * zoom : undefined;
	const isZoomed = zoom > MIN_ZOOM;

	return (
		<div ref={rootRef} role="presentation" className="flex h-full min-h-0 flex-col" onClick={handleClick}>
			<div className="pt-safe shrink-0">
				<div
					ref={toolbarRef}
					className="flex items-center justify-end gap-1.5 py-2.5 pr-[max(0.75rem,env(safe-area-inset-right,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] sm:pr-[max(1rem,env(safe-area-inset-right,0px))] sm:pl-[max(1rem,env(safe-area-inset-left,0px))]"
				>
					{/* The timer turns see-through yellow or red near the end, so it needs white behind it. */}
					{status && <div className="mr-auto flex min-w-0 shrink-0 rounded-md bg-white">{status}</div>}
					<div className="bg-primary-1000/80 flex items-center rounded-md inset-ring inset-ring-neutral-100/15">
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Perkecil gambar"
							disabled={zoom <= MIN_ZOOM}
							onClick={() => applyZoom(zoomRef.current - ZOOM_STEP)}
							className={viewerControlClass}
						>
							<MagnifyingGlassMinusIcon weight="bold" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="default"
							aria-label="Atur ulang zoom gambar"
							disabled={!isZoomed}
							onClick={resetZoom}
							className={cn(viewerControlClass, "min-w-14 px-2 font-medium tabular-nums disabled:text-neutral-100/85")}
						>
							{Math.round(zoom * 100)}%
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label="Perbesar gambar"
							disabled={zoom >= MAX_ZOOM}
							onClick={() => applyZoom(zoomRef.current + ZOOM_STEP)}
							className={viewerControlClass}
						>
							<MagnifyingGlassPlusIcon weight="bold" />
						</Button>
					</div>
					<DialogClose
						render={
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label="Tutup gambar"
								className={cn(viewerControlClass, "bg-primary-1000/80 inset-ring inset-ring-neutral-100/15")}
							/>
						}
					>
						<XIcon weight="bold" />
					</DialogClose>
				</div>
			</div>

			<div
				ref={scrollRef}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerUp}
				className={cn(
					"flex min-h-0 flex-1 touch-pan-x touch-pan-y overflow-auto overscroll-contain pt-4 pr-[max(1rem,env(safe-area-inset-right,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))]",
					isZoomed && "cursor-grab active:cursor-grabbing",
				)}
			>
				<img
					ref={imageRef}
					src={src}
					alt={alt}
					title={title}
					draggable={false}
					referrerPolicy="no-referrer"
					onLoad={(event) => {
						const { naturalWidth, naturalHeight } = event.currentTarget;
						if (naturalWidth > 0 && naturalHeight > 0) {
							setNaturalSize({ width: naturalWidth, height: naturalHeight });
						}
					}}
					style={hasSizes ? { width: displayWidth, height: displayHeight } : undefined}
					className={cn(
						"m-auto! block shrink-0 rounded-none! bg-neutral-100 select-none",
						hasSizes ? "max-h-none! max-w-none!" : "max-h-full max-w-full object-contain",
					)}
				/>
			</div>
		</div>
	);
}
