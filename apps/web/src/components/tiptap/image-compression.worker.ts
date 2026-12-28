type OutputImageFormat = "image/webp" | "image/jpeg";

export interface CompressWorkerRequest {
	id: number;
	file: File;
	maxDimension: number;
	quality: number;
	outputFormat: OutputImageFormat;
}

export type CompressWorkerResponse =
	{ id: number; ok: true; blob: Blob | null } | { id: number; ok: false; reason: "decode-failed" | "encode-failed" };

const FALLBACK_OUTPUT_TYPE = "image/jpeg";
const SKIPPED_MIME_TYPES = new Set(["image/gif", "image/svg+xml"]);

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isOutputImageFormat(value: unknown): value is OutputImageFormat {
	return value === "image/webp" || value === "image/jpeg";
}

function isCompressRequest(value: unknown): value is CompressWorkerRequest {
	if (!isRecord(value)) return false;
	return (
		typeof value.id === "number" &&
		value.file instanceof Blob &&
		typeof value.maxDimension === "number" &&
		typeof value.quality === "number" &&
		isOutputImageFormat(value.outputFormat)
	);
}

function calculateTargetDimensions(width: number, height: number, maxDimension: number) {
	const longestEdge = Math.max(width, height);
	if (!Number.isFinite(maxDimension) || maxDimension <= 0 || longestEdge <= maxDimension) {
		return { width, height };
	}
	const scale = maxDimension / longestEdge;
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale)),
	};
}

async function tryEncode(
	canvas: OffscreenCanvas,
	context: OffscreenCanvasRenderingContext2D,
	bitmap: ImageBitmap,
	width: number,
	height: number,
	mimeType: OutputImageFormat,
	quality: number,
) {
	if (mimeType === FALLBACK_OUTPUT_TYPE) {
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, width, height);
	}
	context.drawImage(bitmap, 0, 0, width, height);
	try {
		const blob = await canvas.convertToBlob({ type: mimeType, quality });
		return { blob: blob.type === mimeType ? blob : null, failed: false };
	} catch {
		return { blob: null, failed: true };
	}
}

async function compressInWorker(request: CompressWorkerRequest): Promise<CompressWorkerResponse> {
	const { id, file, maxDimension, quality, outputFormat } = request;
	if (file.size === 0 || SKIPPED_MIME_TYPES.has(file.type.toLowerCase())) {
		return { id, ok: true, blob: null };
	}

	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return { id, ok: false, reason: "decode-failed" };
	}

	try {
		const { width, height } = calculateTargetDimensions(bitmap.width, bitmap.height, maxDimension);
		const canvas = new OffscreenCanvas(width, height);
		const context = canvas.getContext("2d");
		if (!context) {
			return { id, ok: false, reason: "encode-failed" };
		}

		let encoded = await tryEncode(canvas, context, bitmap, width, height, outputFormat, quality);
		if (!encoded.blob && outputFormat !== FALLBACK_OUTPUT_TYPE) {
			encoded = await tryEncode(canvas, context, bitmap, width, height, FALLBACK_OUTPUT_TYPE, quality);
		}

		if (!encoded.blob) {
			return encoded.failed ? { id, ok: false, reason: "encode-failed" } : { id, ok: true, blob: null };
		}
		if (encoded.blob.size === 0 || encoded.blob.size >= file.size) {
			return { id, ok: true, blob: null };
		}
		return { id, ok: true, blob: encoded.blob };
	} catch {
		return { id, ok: false, reason: "encode-failed" };
	} finally {
		bitmap.close();
	}
}

self.addEventListener("message", (event: MessageEvent) => {
	if (!isCompressRequest(event.data)) return;
	void compressInWorker(event.data).then((response) => {
		self.postMessage(response);
	});
});
