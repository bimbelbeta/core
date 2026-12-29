import { useCallback, useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/utils";
import { capStrokePoints, normalizePoint } from "../-hooks/use-scratchpad-storage";
import type {
	ScratchpadInk,
	ScratchpadPoint,
	ScratchpadStroke,
	ScratchpadTool,
} from "../-hooks/use-scratchpad-storage";

const PEN_WIDTH = 2.5;
const ERASER_WIDTH = 20;
const MIN_POINT_DISTANCE = 0.0015;
const MAX_DPR = 3;

const INK_TOKEN_VARS: Record<ScratchpadInk, string> = {
	neutral: "--color-neutral-1000",
	primary: "--primary",
	danger: "--destructive",
};

const INK_FALLBACKS: Record<ScratchpadInk, string> = {
	neutral: "black",
	primary: "dodgerblue",
	danger: "crimson",
};

function resolveInkColor(canvas: HTMLCanvasElement, ink: ScratchpadInk) {
	const value = getComputedStyle(canvas).getPropertyValue(INK_TOKEN_VARS[ink]).trim();
	return value || INK_FALLBACKS[ink];
}

function drawStroke(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	stroke: ScratchpadStroke,
	width: number,
	height: number,
) {
	const firstPoint = stroke.points[0];
	if (!firstPoint || width <= 0 || height <= 0) return;

	context.save();
	context.lineCap = "round";
	context.lineJoin = "round";
	if (stroke.tool === "eraser") {
		context.globalCompositeOperation = "destination-out";
		context.lineWidth = ERASER_WIDTH;
		context.strokeStyle = "black";
		context.fillStyle = "black";
	} else {
		const color = resolveInkColor(canvas, stroke.ink);
		context.globalCompositeOperation = "source-over";
		context.lineWidth = PEN_WIDTH;
		context.strokeStyle = color;
		context.fillStyle = color;
	}

	if (stroke.points.length === 1) {
		const radius = context.lineWidth / 2;
		context.beginPath();
		context.arc(firstPoint.posX * width, firstPoint.posY * height, radius, 0, Math.PI * 2);
		context.fill();
		context.restore();
		return;
	}

	context.beginPath();
	context.moveTo(firstPoint.posX * width, firstPoint.posY * height);
	for (let i = 1; i < stroke.points.length; i += 1) {
		const point = stroke.points[i];
		if (!point) continue;
		context.lineTo(point.posX * width, point.posY * height);
	}
	context.stroke();
	context.restore();
}

function drawSegment(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	tool: ScratchpadTool,
	ink: ScratchpadInk,
	previous: ScratchpadPoint,
	next: ScratchpadPoint,
	width: number,
	height: number,
) {
	drawStroke(context, canvas, { tool, ink, points: [previous, next] }, width, height);
}

function isFarEnough(previous: ScratchpadPoint, next: ScratchpadPoint) {
	const deltaX = next.posX - previous.posX;
	const deltaY = next.posY - previous.posY;
	return deltaX * deltaX + deltaY * deltaY >= MIN_POINT_DISTANCE * MIN_POINT_DISTANCE;
}

export function ExamScratchpadCanvas({
	strokes,
	tool,
	ink,
	onCommitStroke,
}: {
	strokes: ScratchpadStroke[];
	tool: ScratchpadTool;
	ink: ScratchpadInk;
	onCommitStroke: (stroke: ScratchpadStroke) => void;
}) {
	const containerRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const sizeRef = useRef({ width: 0, height: 0 });
	const strokesRef = useRef(strokes);
	const activeStrokeRef = useRef<ScratchpadStroke | null>(null);
	const activePointerIdRef = useRef<number | null>(null);

	const redrawAll = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const context = canvas.getContext("2d");
		if (!context) return;
		const { width, height } = sizeRef.current;
		if (width <= 0 || height <= 0) return;

		context.clearRect(0, 0, width, height);
		for (const stroke of strokesRef.current) {
			drawStroke(context, canvas, stroke, width, height);
		}
		if (activeStrokeRef.current) {
			drawStroke(context, canvas, activeStrokeRef.current, width, height);
		}
	}, []);

	useEffect(() => {
		strokesRef.current = strokes;
		redrawAll();
	}, [strokes, redrawAll]);

	useEffect(() => {
		const container = containerRef.current;
		const canvas = canvasRef.current;
		if (!container || !canvas) return;

		const resize = () => {
			const rect = container.getBoundingClientRect();
			const width = Math.max(0, Math.floor(rect.width));
			const height = Math.max(0, Math.floor(rect.height));
			if (width === 0 || height === 0) return;

			const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
			sizeRef.current = { width, height };
			canvas.width = Math.floor(width * dpr);
			canvas.height = Math.floor(height * dpr);

			const context = canvas.getContext("2d");
			if (!context) return;
			context.setTransform(dpr, 0, 0, dpr, 0, 0);
			redrawAll();
		};

		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(container);
		return () => observer.disconnect();
	}, [redrawAll]);

	const readNormalizedPoint = (clientX: number, clientY: number) => {
		const canvas = canvasRef.current;
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return null;
		return normalizePoint((clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height);
	};

	const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		if (activePointerIdRef.current !== null) return;

		const canvas = canvasRef.current;
		const context = canvas?.getContext("2d");
		const point = readNormalizedPoint(event.clientX, event.clientY);
		if (!canvas || !context || !point) return;

		event.preventDefault();
		canvas.setPointerCapture(event.pointerId);
		activePointerIdRef.current = event.pointerId;

		const stroke: ScratchpadStroke = { tool, ink, points: [point] };
		activeStrokeRef.current = stroke;
		drawStroke(context, canvas, stroke, sizeRef.current.width, sizeRef.current.height);
	};

	const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		if (event.pointerId !== activePointerIdRef.current) return;
		const canvas = canvasRef.current;
		const context = canvas?.getContext("2d");
		const activeStroke = activeStrokeRef.current;
		if (!canvas || !context || !activeStroke) return;

		const coalesced =
			typeof event.nativeEvent.getCoalescedEvents === "function"
				? event.nativeEvent.getCoalescedEvents()
				: [event.nativeEvent];
		const samples = coalesced.length > 0 ? coalesced : [event.nativeEvent];

		for (const sample of samples) {
			const previous = activeStroke.points.at(-1);
			const next = readNormalizedPoint(sample.clientX, sample.clientY);
			if (!previous || !next || !isFarEnough(previous, next)) continue;

			activeStroke.points.push(next);
			drawSegment(
				context,
				canvas,
				activeStroke.tool,
				activeStroke.ink,
				previous,
				next,
				sizeRef.current.width,
				sizeRef.current.height,
			);
		}
	};

	const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		if (event.pointerId !== activePointerIdRef.current) return;
		const canvas = canvasRef.current;
		const activeStroke = activeStrokeRef.current;

		activePointerIdRef.current = null;
		activeStrokeRef.current = null;
		if (canvas?.hasPointerCapture(event.pointerId)) {
			canvas.releasePointerCapture(event.pointerId);
		}
		if (!activeStroke || activeStroke.points.length === 0) return;

		onCommitStroke({
			tool: activeStroke.tool,
			ink: activeStroke.ink,
			points: capStrokePoints(activeStroke.points),
		});
	};

	return (
		<div
			ref={containerRef}
			data-drawer-no-drag=""
			className="border-border bg-card relative min-h-64 flex-1 overflow-hidden rounded-lg border"
		>
			<canvas
				ref={canvasRef}
				data-drawer-no-drag=""
				aria-label="Kanvas coret-coret"
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={finishStroke}
				onPointerCancel={finishStroke}
				className={cn("block size-full touch-none", tool === "eraser" ? "cursor-cell" : "cursor-crosshair")}
			/>
		</div>
	);
}
