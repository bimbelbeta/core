import type { CompressWorkerRequest, CompressWorkerResponse } from "./image-compression.worker";

export type CompressImageResult = { ok: true; file: File; compressed: boolean } | { ok: false; error: string };

const DEFAULT_MAX_DIMENSION = 1920;
const DEFAULT_QUALITY = 0.82;
const DEFAULT_OUTPUT_FORMAT = "image/webp" as const;
const COMPRESSION_TIMEOUT_MS = 15_000;
const DECODE_FAILED_ERROR = "File gambar rusak atau format tidak didukung browser.";
const SKIPPED_MIME_TYPES = new Set(["image/gif", "image/svg+xml"]);

const EXTENSION_BY_MIME = new Map<string, string>([
	["image/webp", ".webp"],
	["image/jpeg", ".jpg"],
]);

interface PendingRequest {
	file: File;
	resolve: (result: CompressImageResult) => void;
	timer: ReturnType<typeof setTimeout>;
}

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isWorkerResponse(value: unknown): value is CompressWorkerResponse {
	if (!isRecord(value) || typeof value.id !== "number" || typeof value.ok !== "boolean") {
		return false;
	}
	if (value.ok) {
		return value.blob === null || value.blob instanceof Blob;
	}
	return value.reason === "decode-failed" || value.reason === "encode-failed";
}

function shouldSkipCompression(file: File) {
	const mimeType = file.type.toLowerCase();
	if (SKIPPED_MIME_TYPES.has(mimeType)) return true;
	if (mimeType && !mimeType.startsWith("image/")) return true;
	return false;
}

function isCompressionSupported() {
	return (
		typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap === "function"
	);
}

function replaceFileExtension(fileName: string, mimeType: string) {
	const extension = EXTENSION_BY_MIME.get(mimeType);
	if (!extension) return fileName;
	const lastDotIndex = fileName.lastIndexOf(".");
	const lastSlashIndex = Math.max(fileName.lastIndexOf("/"), fileName.lastIndexOf("\\"));
	const baseName = lastDotIndex > lastSlashIndex + 1 ? fileName.slice(0, lastDotIndex) : fileName;
	return `${baseName}${extension}`;
}

function resetWorker() {
	const activeWorker = workerInstance;
	workerInstance = null;
	if (activeWorker) {
		activeWorker.terminate();
	}
	const requests = Array.from(pendingRequests.values());
	pendingRequests.clear();
	for (const pending of requests) {
		clearTimeout(pending.timer);
		pending.resolve({ ok: true, file: pending.file, compressed: false });
	}
}

function handleWorkerMessage(event: MessageEvent) {
	if (!isWorkerResponse(event.data)) return;
	const pending = pendingRequests.get(event.data.id);
	if (!pending) return;
	pendingRequests.delete(event.data.id);
	clearTimeout(pending.timer);

	if (!event.data.ok) {
		if (event.data.reason === "decode-failed") {
			pending.resolve({ ok: false, error: DECODE_FAILED_ERROR });
			return;
		}
		pending.resolve({ ok: true, file: pending.file, compressed: false });
		return;
	}

	if (!event.data.blob || event.data.blob.size === 0 || event.data.blob.size >= pending.file.size) {
		pending.resolve({ ok: true, file: pending.file, compressed: false });
		return;
	}

	const compressedFile = new File([event.data.blob], replaceFileExtension(pending.file.name, event.data.blob.type), {
		type: event.data.blob.type,
		lastModified: pending.file.lastModified,
	});
	pending.resolve({ ok: true, file: compressedFile, compressed: true });
}

function getWorker() {
	if (workerInstance) return workerInstance;
	try {
		const worker = new Worker(new URL("./image-compression.worker.ts", import.meta.url), {
			type: "module",
		});
		worker.addEventListener("message", (event) => {
			if (workerInstance !== worker) return;
			handleWorkerMessage(event);
		});
		worker.addEventListener("error", () => {
			if (workerInstance !== worker) return;
			resetWorker();
		});
		worker.addEventListener("messageerror", () => {
			if (workerInstance !== worker) return;
			resetWorker();
		});
		workerInstance = worker;
		return worker;
	} catch {
		return null;
	}
}

export function compressImage(file: File): Promise<CompressImageResult> {
	if (file.size === 0 || shouldSkipCompression(file) || !isCompressionSupported()) {
		return Promise.resolve({ ok: true, file, compressed: false });
	}

	const worker = getWorker();
	if (!worker) {
		return Promise.resolve({ ok: true, file, compressed: false });
	}

	const id = nextRequestId++;
	const request: CompressWorkerRequest = {
		id,
		file,
		maxDimension: DEFAULT_MAX_DIMENSION,
		quality: DEFAULT_QUALITY,
		outputFormat: DEFAULT_OUTPUT_FORMAT,
	};

	return new Promise((resolve) => {
		const timer = setTimeout(() => {
			if (!pendingRequests.has(id)) return;
			resetWorker();
		}, COMPRESSION_TIMEOUT_MS);

		pendingRequests.set(id, { file, resolve, timer });

		try {
			worker.postMessage(request);
		} catch {
			pendingRequests.delete(id);
			clearTimeout(timer);
			resolve({ ok: true, file, compressed: false });
		}
	});
}
