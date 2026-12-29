export type ScratchpadInk = "neutral" | "primary" | "danger";

export type ScratchpadTool = "pen" | "eraser";

export interface ScratchpadPoint {
	posX: number;
	posY: number;
}

export interface ScratchpadStroke {
	tool: ScratchpadTool;
	ink: ScratchpadInk;
	points: ScratchpadPoint[];
}

interface ScratchpadData {
	strokes: ScratchpadStroke[];
	notes: string;
}

const KEY_PREFIX = "scratchpad-";
const MAX_STROKES = 200;
const MAX_POINTS_PER_STROKE = 1000;
const MAX_NOTES_LENGTH = 10_000;
const MAX_SERIALIZED_LENGTH = 400_000;

const EMPTY_SCRATCHPAD: ScratchpadData = {
	strokes: [],
	notes: "",
};

const VALID_TOOLS = new Set<string>(["pen", "eraser"]);
const VALID_INKS = new Set<string>(["neutral", "primary", "danger"]);

function scratchpadKey(attemptId: number, subtestId: number) {
	return `${KEY_PREFIX}${attemptId}-${subtestId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidTool(value: unknown): value is ScratchpadTool {
	return typeof value === "string" && VALID_TOOLS.has(value);
}

function isValidInk(value: unknown): value is ScratchpadInk {
	return typeof value === "string" && VALID_INKS.has(value);
}

function clampUnit(value: number) {
	const clamped = Math.max(0, Math.min(1, value));
	return Math.round(clamped * 10_000) / 10_000;
}

function parsePoint(value: unknown): ScratchpadPoint | null {
	if (!isRecord(value)) return null;
	const { posX, posY } = value;
	if (typeof posX !== "number" || typeof posY !== "number") return null;
	if (!Number.isFinite(posX) || !Number.isFinite(posY)) return null;
	return { posX: clampUnit(posX), posY: clampUnit(posY) };
}

function parseStroke(value: unknown): ScratchpadStroke | null {
	if (!isRecord(value)) return null;
	const { tool, ink, points } = value;
	if (!isValidTool(tool) || !isValidInk(ink) || !Array.isArray(points)) return null;

	const parsedPoints: ScratchpadPoint[] = [];
	const limit = Math.min(points.length, MAX_POINTS_PER_STROKE);
	for (let i = 0; i < limit; i += 1) {
		const point = parsePoint(points[i]);
		if (point) parsedPoints.push(point);
	}
	if (parsedPoints.length === 0) return null;

	return { tool, ink, points: parsedPoints };
}

function parseScratchpad(raw: string): ScratchpadData {
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!isRecord(parsed)) return EMPTY_SCRATCHPAD;

		const strokes: ScratchpadStroke[] = [];
		if (Array.isArray(parsed.strokes)) {
			const startIndex = Math.max(0, parsed.strokes.length - MAX_STROKES);
			for (let i = startIndex; i < parsed.strokes.length; i += 1) {
				const stroke = parseStroke(parsed.strokes[i]);
				if (stroke) strokes.push(stroke);
			}
		}

		const notes = typeof parsed.notes === "string" ? parsed.notes.slice(0, MAX_NOTES_LENGTH) : "";
		return { strokes, notes };
	} catch {
		return EMPTY_SCRATCHPAD;
	}
}

export function normalizePoint(posX: number, posY: number): ScratchpadPoint {
	return { posX: clampUnit(posX), posY: clampUnit(posY) };
}

export function capStrokePoints(points: ScratchpadPoint[]) {
	return points.length > MAX_POINTS_PER_STROKE ? points.slice(0, MAX_POINTS_PER_STROKE) : points;
}

export function readScratchpad(attemptId: number, subtestId: number): ScratchpadData {
	if (typeof window === "undefined") return EMPTY_SCRATCHPAD;
	try {
		const raw = window.localStorage.getItem(scratchpadKey(attemptId, subtestId));
		if (!raw) return EMPTY_SCRATCHPAD;
		return parseScratchpad(raw);
	} catch {
		return EMPTY_SCRATCHPAD;
	}
}

export function writeScratchpad(attemptId: number, subtestId: number, data: ScratchpadData): boolean {
	if (typeof window === "undefined") return false;
	const key = scratchpadKey(attemptId, subtestId);
	const trimmedNotes = data.notes.slice(0, MAX_NOTES_LENGTH);
	let trimmedStrokes = data.strokes.slice(-MAX_STROKES);

	try {
		if (trimmedStrokes.length === 0 && trimmedNotes.length === 0) {
			window.localStorage.removeItem(key);
			return true;
		}

		let serialized = JSON.stringify({ strokes: trimmedStrokes, notes: trimmedNotes });
		while (serialized.length > MAX_SERIALIZED_LENGTH && trimmedStrokes.length > 0) {
			const dropCount = Math.max(1, Math.floor(trimmedStrokes.length * 0.1));
			trimmedStrokes = trimmedStrokes.slice(dropCount);
			serialized = JSON.stringify({ strokes: trimmedStrokes, notes: trimmedNotes });
		}

		if (serialized.length > MAX_SERIALIZED_LENGTH) return false;
		window.localStorage.setItem(key, serialized);
		return true;
	} catch {
		return false;
	}
}

export function clearAttemptScratchpad(attemptId: number) {
	if (typeof window === "undefined") return;
	try {
		const prefix = `${KEY_PREFIX}${attemptId}-`;
		const keysToRemove: string[] = [];
		for (let i = 0; i < window.localStorage.length; i += 1) {
			const key = window.localStorage.key(i);
			if (key?.startsWith(prefix)) keysToRemove.push(key);
		}
		for (const key of keysToRemove) {
			window.localStorage.removeItem(key);
		}
	} catch {
		// Storage can be unavailable in private browsing or restricted contexts.
	}
}
