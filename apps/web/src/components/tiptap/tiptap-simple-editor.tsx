import { FEATURE_FLAGS } from "@bimbelbeta/contract/common/feature-flags";
import {
	ArrowClockwiseIcon,
	ArrowCounterClockwiseIcon,
	CheckSquareIcon,
	CodeBlockIcon,
	CodeIcon,
	HighlighterIcon,
	ImageIcon,
	InfoIcon,
	LinkIcon,
	ListBulletsIcon,
	ListNumbersIcon,
	QuotesIcon,
	TextAlignCenterIcon,
	TextAlignJustifyIcon,
	TextAlignLeftIcon,
	TextAlignRightIcon,
	TextBIcon,
	TextHIcon,
	TextItalicIcon,
	TextStrikethroughIcon,
	TextSubscriptIcon,
	TextSuperscriptIcon,
	TextUnderlineIcon,
	TrashIcon,
	UploadSimpleIcon,
	XIcon,
} from "@phosphor-icons/react";
import { NodeSelection } from "@tiptap/pm/state";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileInput, FileInputTrigger } from "@/components/ui/file-input";
import type { FileRejection } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { Toggle, ToggleGroup } from "@/components/ui/toggle";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { TIPTAP_EXTENSIONS } from "./extensions";
import { compressImage } from "./image-compression";
import type { CompressImageResult } from "./image-compression";
import { ImageGalleryDialog } from "./image-gallery-dialog";
import { normalizeImageUrl, probeImageUrl } from "./image-url";
import { FormulaPopover } from "./tiptap-formula-popover";
import katexCss from "katex/dist/katex.min.css?url";
import "./tiptap-styles.css";

interface TiptapSimpleEditorProps {
	content?: Record<string, unknown>;
	onChange?: (content: Record<string, unknown>) => void;
	onUploadingChange?: (isUploading: boolean) => void;
	label: string;
	toolbarActions?: React.ReactNode;
	showUploadInfo?: boolean;
}

const HIGHLIGHT_COLORS = [
	{ label: "Kuning", value: "#fef08a" },
	{ label: "Hijau", value: "#bbf7d0" },
	{ label: "Biru", value: "#bfdbfe" },
	{ label: "Merah Muda", value: "#fbcfe8" },
	{ label: "Oranye", value: "#fed7aa" },
] as const;

const HEADING_LEVELS = [1, 2, 3, 4] as const;

const ALIGNMENTS = [
	{ value: "left", label: "Rata kiri", icon: TextAlignLeftIcon },
	{ value: "center", label: "Rata tengah", icon: TextAlignCenterIcon },
	{ value: "right", label: "Rata kanan", icon: TextAlignRightIcon },
	{ value: "justify", label: "Rata kiri-kanan", icon: TextAlignJustifyIcon },
] as const;

function FormatToggle({
	pressed,
	label,
	onToggle,
	children,
}: {
	pressed: boolean;
	label: string;
	onToggle: () => void;
	children: React.ReactNode;
}) {
	return (
		<Toggle
			variant="ghost"
			size="icon-xs"
			aria-label={label}
			title={label}
			pressed={pressed}
			onPressedChange={onToggle}
		>
			{children}
		</Toggle>
	);
}

type ImageUploadPhase = "compressing" | "uploading";

type ImageSubmitState =
	| { status: "idle" }
	| { status: "checking" }
	| { status: "compressing" }
	| { status: "uploading" }
	| { status: "error"; message: string };

interface EditorUploadError {
	id: number;
	fileName?: string;
	reason: string;
}

interface EditorUploadState {
	pendingCount: number;
	compressingCount: number;
	uploadingCount: number;
	errors: EditorUploadError[];
}

interface TrackedPosition {
	pos: number;
}

const IDLE_UPLOAD_STATE: EditorUploadState = {
	pendingCount: 0,
	compressingCount: 0,
	uploadingCount: 0,
	errors: [],
};

const MAX_RAW_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 60_000;
const UPLOAD_TIMEOUT_ERROR = "Waktu unggah gambar habis. Coba lagi.";
const IMAGE_MIME_TYPE_PATTERN = /^image\/[\w.+-]+$/;
const RICH_HTML_SELECTOR = "table, ul, ol, pre, blockquote, h1, h2, h3, h4, h5, h6, video, audio, iframe";

function hasMeaningfulHtmlBeyondSingleImage(html: string): boolean {
	if (!html.trim()) return false;
	if (typeof DOMParser === "undefined") return false;
	const doc = new DOMParser().parseFromString(html, "text/html");
	if ((doc.body.textContent ?? "").trim().length > 0) return true;
	if (doc.body.querySelector(RICH_HTML_SELECTOR)) return true;
	if (doc.body.querySelectorAll("img").length > 1) return true;
	return false;
}

function moveSelectionToTextAfter(editor: Editor, position: number, focus: boolean) {
	const nextPos = Math.max(0, Math.min(position, editor.state.doc.content.size));
	const resolved = editor.state.doc.resolve(nextPos);
	const fixChain = editor.chain();
	if (focus) {
		fixChain.focus();
	}
	if (resolved.parent.inlineContent) {
		fixChain.setTextSelection(nextPos).run();
	} else if (resolved.nodeAfter?.isTextblock) {
		fixChain.setTextSelection(nextPos + 1).run();
	} else {
		fixChain
			.insertContentAt(nextPos, { type: "paragraph" }, { updateSelection: false })
			.setTextSelection(nextPos + 1)
			.run();
	}
}

function insertImageAtPosition(
	editor: Editor,
	position: number,
	src: string,
	options?: { focus?: boolean; updateSelection?: boolean },
): number {
	const clampedPosition = Math.max(0, Math.min(position, editor.state.doc.content.size));
	const updateSelection = options?.updateSelection ?? false;
	const wasNodeSelection = editor.state.selection instanceof NodeSelection;
	let insertedEnd = clampedPosition;

	const captureTransaction = ({
		transaction,
	}: {
		transaction: {
			docChanged: boolean;
			mapping: {
				maps: readonly {
					forEach: (callback: (oldStart: number, oldEnd: number, newStart: number, newEnd: number) => void) => void;
				}[];
			};
		};
	}) => {
		if (!transaction.docChanged) return;
		for (const stepMap of transaction.mapping.maps) {
			stepMap.forEach((_oldStart, _oldEnd, _newStart, newEnd) => {
				insertedEnd = newEnd;
			});
		}
	};

	editor.on("transaction", captureTransaction);
	try {
		const chain = editor.chain();
		if (options?.focus) {
			chain.focus();
		}
		chain.insertContentAt(clampedPosition, { type: "image", attrs: { src } }, { updateSelection }).run();
	} finally {
		editor.off("transaction", captureTransaction);
	}

	if (!updateSelection && !editor.isDestroyed && !wasNodeSelection && editor.state.selection instanceof NodeSelection) {
		moveSelectionToTextAfter(editor, insertedEnd, Boolean(options?.focus));
	}

	return insertedEnd;
}

function insertImageFromToolbar(editor: Editor, src: string) {
	const insertedEnd = insertImageAtPosition(editor, editor.state.selection.to, src, {
		focus: true,
		updateSelection: false,
	});
	if (!editor.isDestroyed) {
		moveSelectionToTextAfter(editor, insertedEnd, true);
	}
}

function getImageFiles(fileList: FileList | null | undefined) {
	if (!fileList) return [];
	return Array.from(fileList).filter((file) => file.type.startsWith("image/"));
}

function getImageRejectionMessage(rejected: readonly FileRejection[]): string {
	const reasons = rejected[0]?.reasons ?? [];
	if (reasons.includes("file-type")) return "File harus berupa gambar.";
	if (reasons.includes("file-too-large")) return "Ukuran gambar maksimal 20 MB.";
	return "File gambar tidak valid.";
}

type UploadQuestionImageResult =
	{ ok: true; url: string } | { ok: false; aborted: true } | { ok: false; aborted?: false; error: string };

function compressImageWithSignal(file: File, abortSignal: AbortSignal): Promise<CompressImageResult | "aborted"> {
	if (abortSignal.aborted) {
		return Promise.resolve("aborted");
	}
	return new Promise((resolve, reject) => {
		const handleAbort = () => {
			resolve("aborted");
		};
		abortSignal.addEventListener("abort", handleAbort, { once: true });
		compressImage(file).then(
			(result) => {
				abortSignal.removeEventListener("abort", handleAbort);
				resolve(result);
			},
			(error: unknown) => {
				abortSignal.removeEventListener("abort", handleAbort);
				reject(error);
			},
		);
	});
}

async function uploadQuestionImage(
	file: File,
	onStatusChange?: (phase: ImageUploadPhase) => void,
	signal?: AbortSignal,
): Promise<UploadQuestionImageResult> {
	if (signal?.aborted) {
		return { ok: false, aborted: true };
	}
	if (!IMAGE_MIME_TYPE_PATTERN.test(file.type)) {
		return { ok: false, error: "File harus berupa gambar." };
	}
	if (file.size === 0) {
		return { ok: false, error: "File gambar tidak valid." };
	}
	if (file.size > MAX_RAW_IMAGE_SIZE_BYTES) {
		return { ok: false, error: "Ukuran gambar maksimal 20 MB." };
	}

	const controller = new AbortController();
	let timedOut = false;
	const timeoutId = setTimeout(() => {
		timedOut = true;
		controller.abort();
	}, UPLOAD_TIMEOUT_MS);
	const handleExternalAbort = () => controller.abort();
	if (signal) {
		if (signal.aborted) {
			controller.abort();
		} else {
			signal.addEventListener("abort", handleExternalAbort, { once: true });
		}
	}

	try {
		onStatusChange?.("compressing");
		const compression = await compressImageWithSignal(file, controller.signal);
		if (compression === "aborted" || controller.signal.aborted) {
			if (signal?.aborted) {
				return { ok: false, aborted: true };
			}
			if (timedOut) {
				return { ok: false, error: UPLOAD_TIMEOUT_ERROR };
			}
			return { ok: false, aborted: true };
		}
		if (!compression.ok) {
			return { ok: false, error: compression.error };
		}
		const compressedFile = compression.file;

		if (!IMAGE_MIME_TYPE_PATTERN.test(compressedFile.type)) {
			return { ok: false, error: "File harus berupa gambar." };
		}
		if (compressedFile.size === 0) {
			return { ok: false, error: "File gambar tidak valid." };
		}
		if (compressedFile.size > MAX_IMAGE_SIZE_BYTES) {
			return {
				ok: false,
				error: compression.compressed
					? "Ukuran gambar masih melebihi 5 MB setelah dikompresi. Gunakan gambar beresolusi lebih kecil."
					: "Ukuran gambar melebihi 5 MB.",
			};
		}

		onStatusChange?.("uploading");
		let uploadRequestError: unknown;
		const upload = await orpc.admin.tryout.questions.createImageUpload
			.call(
				{ name: compressedFile.name, size: compressedFile.size, type: compressedFile.type },
				{ signal: controller.signal },
			)
			.catch((error: unknown) => {
				uploadRequestError = error;
				return undefined;
			});
		if (signal?.aborted) {
			return { ok: false, aborted: true };
		}
		if (timedOut) {
			return { ok: false, error: UPLOAD_TIMEOUT_ERROR };
		}
		if (!upload) {
			return {
				ok: false,
				error: uploadRequestError
					? getErrorMessage(uploadRequestError)
					: "Gagal menyiapkan unggahan gambar. Coba lagi beberapa saat.",
			};
		}

		try {
			const putResponse = await fetch(upload.uploadUrl, {
				method: "PUT",
				headers: { "Content-Type": compressedFile.type },
				body: compressedFile,
				signal: controller.signal,
			});

			if (!putResponse.ok) {
				return {
					ok: false,
					error: "Gagal mengunggah gambar ke server penyimpanan. Periksa koneksi internet lalu coba lagi.",
				};
			}

			return { ok: true, url: upload.url };
		} catch (error) {
			if (error instanceof Error && error.name === "AbortError") {
				if (signal?.aborted) {
					return { ok: false, aborted: true };
				}
				if (timedOut) {
					return { ok: false, error: UPLOAD_TIMEOUT_ERROR };
				}
			}
			return {
				ok: false,
				error: "Gagal mengunggah gambar ke server penyimpanan. Periksa koneksi internet lalu coba lagi.",
			};
		}
	} finally {
		clearTimeout(timeoutId);
		signal?.removeEventListener("abort", handleExternalAbort);
	}
}

function HighlightPopover({ editor, isActive }: { editor: Editor; isActive: boolean }) {
	return (
		<Popover>
			<ToolbarButton
				render={<PopoverTrigger />}
				aria-label="Highlight"
				title="Highlight"
				className={cn(isActive && "bg-muted text-foreground")}
			>
				<HighlighterIcon />
			</ToolbarButton>
			<PopoverContent className="flex w-auto items-center gap-1.5 p-2">
				{HIGHLIGHT_COLORS.map((color) => (
					<button
						key={color.value}
						type="button"
						aria-label={color.label}
						title={color.label}
						onClick={() => editor.chain().focus().toggleHighlight({ color: color.value }).run()}
						className="border-border size-5 cursor-(--cursor-interactive) rounded-full border"
						style={{ backgroundColor: color.value }}
					/>
				))}
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					aria-label="Hapus highlight"
					onClick={() => editor.chain().focus().unsetHighlight().run()}
				>
					<TrashIcon />
				</Button>
			</PopoverContent>
		</Popover>
	);
}

function LinkPopover({ editor, isActive }: { editor: Editor; isActive: boolean }) {
	const [isLinkPopoverOpen, setIsLinkPopoverOpen] = useState(false);
	const [linkUrl, setLinkUrl] = useState("");

	const applyLink = () => {
		const trimmed = linkUrl.trim();
		if (trimmed) {
			editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
		} else {
			editor.chain().focus().unsetLink().run();
		}
		setIsLinkPopoverOpen(false);
	};

	return (
		<Popover
			open={isLinkPopoverOpen}
			onOpenChange={(open) => {
				setIsLinkPopoverOpen(open);
				if (open) {
					const href: unknown = editor.getAttributes("link").href;
					setLinkUrl(typeof href === "string" ? href : "");
				}
			}}
		>
			<ToolbarButton
				render={<PopoverTrigger />}
				aria-label="Link"
				title="Link"
				className={cn(isActive && "bg-muted text-foreground")}
			>
				<LinkIcon />
			</ToolbarButton>
			<PopoverContent className="flex w-72 items-center gap-1.5 p-2">
				<Input
					type="url"
					placeholder="https://..."
					value={linkUrl}
					onChange={(event) => setLinkUrl(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter") {
							event.preventDefault();
							applyLink();
						}
					}}
					className="h-8 text-xs"
				/>
				<Button type="button" size="xs" onClick={applyLink}>
					Simpan
				</Button>
				{isActive && (
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label="Hapus link"
						onClick={() => {
							editor.chain().focus().unsetLink().run();
							setIsLinkPopoverOpen(false);
						}}
					>
						<TrashIcon />
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);
}

function ImagePopover({
	editor,
	onUploadStart,
	onUploadEnd,
}: {
	editor: Editor;
	onUploadStart: () => void;
	onUploadEnd: () => void;
}) {
	const [isImagePopoverOpen, setIsImagePopoverOpen] = useState(false);
	const [imageUrl, setImageUrl] = useState("");
	const [imageSubmitState, setImageSubmitState] = useState<ImageSubmitState>({ status: "idle" });
	const imageProbeIdRef = useRef(0);
	const uploadAbortControllerRef = useRef<AbortController | null>(null);

	useEffect(() => {
		return () => {
			uploadAbortControllerRef.current?.abort();
			uploadAbortControllerRef.current = null;
		};
	}, []);

	const handleImageOpenChange = (open: boolean) => {
		setIsImagePopoverOpen(open);
		if (!open) {
			imageProbeIdRef.current += 1;
			uploadAbortControllerRef.current?.abort();
			uploadAbortControllerRef.current = null;
			setImageUrl("");
			setImageSubmitState({ status: "idle" });
		}
	};

	const applyImage = async () => {
		const normalized = normalizeImageUrl(imageUrl);
		if (!normalized.ok) {
			setImageSubmitState({ status: "error", message: normalized.error });
			return;
		}

		const requestId = imageProbeIdRef.current + 1;
		imageProbeIdRef.current = requestId;
		setImageSubmitState({ status: "checking" });

		const probed = await probeImageUrl(normalized.url);
		if (imageProbeIdRef.current !== requestId) {
			return;
		}

		if (!probed.ok) {
			setImageSubmitState({ status: "error", message: probed.error });
			return;
		}

		if (!editor.isDestroyed) {
			insertImageFromToolbar(editor, probed.url);
		}
		setImageUrl("");
		setImageSubmitState({ status: "idle" });
		setIsImagePopoverOpen(false);
	};

	const handleFileSelected = async (file: File) => {
		const requestId = imageProbeIdRef.current + 1;
		imageProbeIdRef.current = requestId;
		uploadAbortControllerRef.current?.abort();
		const abortController = new AbortController();
		uploadAbortControllerRef.current = abortController;
		onUploadStart();

		try {
			const uploaded = await uploadQuestionImage(
				file,
				(phase) => {
					if (imageProbeIdRef.current === requestId) {
						setImageSubmitState({ status: phase });
					}
				},
				abortController.signal,
			);
			if (imageProbeIdRef.current !== requestId) {
				return;
			}
			if (!uploaded.ok) {
				if (uploaded.aborted) {
					return;
				}
				setImageSubmitState({ status: "error", message: uploaded.error });
				return;
			}

			if (!editor.isDestroyed) {
				insertImageFromToolbar(editor, uploaded.url);
			}
			setImageUrl("");
			setImageSubmitState({ status: "idle" });
			setIsImagePopoverOpen(false);
		} catch {
			if (imageProbeIdRef.current === requestId) {
				setImageSubmitState({
					status: "error",
					message: "Gagal mengunggah gambar. Periksa koneksi internet lalu coba lagi.",
				});
			}
		} finally {
			if (uploadAbortControllerRef.current === abortController) {
				uploadAbortControllerRef.current = null;
			}
			onUploadEnd();
		}
	};

	const isBusy =
		imageSubmitState.status === "checking" ||
		imageSubmitState.status === "compressing" ||
		imageSubmitState.status === "uploading";

	return (
		<Popover open={isImagePopoverOpen} onOpenChange={handleImageOpenChange}>
			<ToolbarButton render={<PopoverTrigger />} aria-label="Sisipkan gambar" title="Sisipkan gambar">
				<ImageIcon />
			</ToolbarButton>
			<PopoverContent className="flex w-80 flex-col gap-2 p-2.5">
				<div className="flex items-center gap-1.5">
					<Input
						type="url"
						placeholder="https://..."
						value={imageUrl}
						autoFocus
						disabled={isBusy}
						onChange={(event) => {
							setImageUrl(event.target.value);
							if (imageSubmitState.status === "error") {
								setImageSubmitState({ status: "idle" });
							}
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								void applyImage();
							}
						}}
						className="h-8 text-xs"
					/>
					<Button type="button" size="xs" disabled={isBusy} onClick={() => void applyImage()}>
						{imageSubmitState.status === "checking" ? "Memeriksa..." : "Tambah"}
					</Button>
				</div>
				{FEATURE_FLAGS.directImageUpload && (
					<FileInput
						accept="image/*"
						maxSize={MAX_RAW_IMAGE_SIZE_BYTES}
						disabled={isBusy}
						value={[]}
						onValueChange={(files) => {
							const file = files[0];
							if (file) void handleFileSelected(file);
						}}
						onReject={(rejected) => {
							setImageSubmitState({ status: "error", message: getImageRejectionMessage(rejected) });
						}}
					>
						<FileInputTrigger render={<Button type="button" variant="outline" size="xs" className="w-full" />}>
							<UploadSimpleIcon className="size-3.5" />
							{imageSubmitState.status === "compressing"
								? "Mengompresi..."
								: imageSubmitState.status === "uploading"
									? "Mengunggah..."
									: "Unggah gambar"}
						</FileInputTrigger>
					</FileInput>
				)}
				{imageSubmitState.status === "error" && (
					<p role="alert" className="text-destructive text-xs leading-snug">
						{imageSubmitState.message}
					</p>
				)}
			</PopoverContent>
		</Popover>
	);
}

function selectToolbarState({ editor }: { editor: Editor }) {
	return {
		canUndo: editor.can().undo(),
		canRedo: editor.can().redo(),
		headingLevel: HEADING_LEVELS.find((level) => editor.isActive("heading", { level })),
		list: editor.isActive("bulletList") || editor.isActive("orderedList") || editor.isActive("taskList"),
		blockquote: editor.isActive("blockquote"),
		codeBlock: editor.isActive("codeBlock"),
		bold: editor.isActive("bold"),
		italic: editor.isActive("italic"),
		strike: editor.isActive("strike"),
		code: editor.isActive("code"),
		underline: editor.isActive("underline"),
		highlight: editor.isActive("highlight"),
		link: editor.isActive("link"),
		formula: editor.isActive("inlineMath") || editor.isActive("blockMath"),
		superscript: editor.isActive("superscript"),
		subscript: editor.isActive("subscript"),
		alignment: ALIGNMENTS.find((item) => editor.isActive({ textAlign: item.value }))?.value,
	};
}

function EditorToolbar({
	editor,
	actions,
	onUploadStart,
	onUploadEnd,
}: {
	editor: Editor;
	actions?: React.ReactNode;
	onUploadStart: () => void;
	onUploadEnd: () => void;
}) {
	// The editor object never changes, so its state has to be subscribed to for the toolbar to follow the cursor.
	const state = useEditorState({ editor, selector: selectToolbarState });

	return (
		<Toolbar aria-label="Alat format teks" className="border-border shrink-0 border-b bg-white px-2 py-1.5">
			<ToolbarButton
				aria-label="Undo"
				title="Undo"
				disabled={!state.canUndo}
				onClick={() => editor.chain().focus().undo().run()}
			>
				<ArrowCounterClockwiseIcon />
			</ToolbarButton>
			<ToolbarButton
				aria-label="Redo"
				title="Redo"
				disabled={!state.canRedo}
				onClick={() => editor.chain().focus().redo().run()}
			>
				<ArrowClockwiseIcon />
			</ToolbarButton>

			<ToolbarSeparator />

			<DropdownMenu>
				<ToolbarButton
					render={<DropdownMenuTrigger />}
					aria-label="Heading"
					title="Heading"
					className={cn(state.headingLevel && "bg-muted text-foreground")}
				>
					<TextHIcon />
				</ToolbarButton>
				<DropdownMenuContent align="start">
					{HEADING_LEVELS.map((level) => (
						<DropdownMenuItem
							key={level}
							onSelect={() => editor.chain().focus().toggleHeading({ level }).run()}
							className={cn(state.headingLevel === level && "bg-muted font-semibold")}
						>
							Heading {level}
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>

			<DropdownMenu>
				<ToolbarButton
					render={<DropdownMenuTrigger />}
					aria-label="List"
					title="List"
					className={cn(state.list && "bg-muted text-foreground")}
				>
					<ListBulletsIcon />
				</ToolbarButton>
				<DropdownMenuContent align="start">
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleBulletList().run()}>
						<ListBulletsIcon /> Daftar poin
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleOrderedList().run()}>
						<ListNumbersIcon /> Daftar bernomor
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleTaskList().run()}>
						<CheckSquareIcon /> Daftar tugas
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<FormatToggle
				label="Blockquote"
				pressed={state.blockquote}
				onToggle={() => editor.chain().focus().toggleBlockquote().run()}
			>
				<QuotesIcon />
			</FormatToggle>
			<FormatToggle
				label="Blok kode"
				pressed={state.codeBlock}
				onToggle={() => editor.chain().focus().toggleCodeBlock().run()}
			>
				<CodeBlockIcon />
			</FormatToggle>

			<ToolbarSeparator />

			<FormatToggle label="Bold" pressed={state.bold} onToggle={() => editor.chain().focus().toggleBold().run()}>
				<TextBIcon />
			</FormatToggle>
			<FormatToggle label="Italic" pressed={state.italic} onToggle={() => editor.chain().focus().toggleItalic().run()}>
				<TextItalicIcon />
			</FormatToggle>
			<FormatToggle
				label="Strikethrough"
				pressed={state.strike}
				onToggle={() => editor.chain().focus().toggleStrike().run()}
			>
				<TextStrikethroughIcon />
			</FormatToggle>
			<FormatToggle label="Code" pressed={state.code} onToggle={() => editor.chain().focus().toggleCode().run()}>
				<CodeIcon />
			</FormatToggle>
			<FormatToggle
				label="Underline"
				pressed={state.underline}
				onToggle={() => editor.chain().focus().toggleUnderline().run()}
			>
				<TextUnderlineIcon />
			</FormatToggle>

			<HighlightPopover editor={editor} isActive={state.highlight} />
			<LinkPopover editor={editor} isActive={state.link} />

			<ToolbarSeparator />

			<FormatToggle
				label="Superscript"
				pressed={state.superscript}
				onToggle={() => editor.chain().focus().toggleSuperscript().run()}
			>
				<TextSuperscriptIcon />
			</FormatToggle>
			<FormatToggle
				label="Subscript"
				pressed={state.subscript}
				onToggle={() => editor.chain().focus().toggleSubscript().run()}
			>
				<TextSubscriptIcon />
			</FormatToggle>

			<ToolbarSeparator />

			<ToggleGroup
				aria-label="Perataan teks"
				deselectable={false}
				value={state.alignment ? [state.alignment] : []}
				onValueChange={([next]) => {
					if (next) editor.chain().focus().setTextAlign(next).run();
				}}
			>
				{ALIGNMENTS.map(({ value, label, icon: Icon }) => (
					<Toggle key={value} value={value} variant="ghost" size="icon-xs" aria-label={label} title={label}>
						<Icon />
					</Toggle>
				))}
			</ToggleGroup>

			<ToolbarSeparator />

			<FormulaPopover editor={editor} isActive={state.formula} />
			<ImagePopover editor={editor} onUploadStart={onUploadStart} onUploadEnd={onUploadEnd} />
			<ImageGalleryDialog editor={editor} />

			{actions && (
				<>
					<ToolbarSeparator />
					{actions}
				</>
			)}
		</Toolbar>
	);
}

function EditorUploadStatus({ state, onDismissErrors }: { state: EditorUploadState; onDismissErrors: () => void }) {
	const activeCount = state.pendingCount + state.compressingCount + state.uploadingCount;
	if (activeCount === 0 && state.errors.length === 0) return null;

	const statusLabel =
		state.uploadingCount > 0
			? activeCount > 1
				? `Mengunggah ${activeCount} gambar...`
				: "Mengunggah gambar..."
			: state.compressingCount > 0
				? activeCount > 1
					? `Mengompresi ${activeCount} gambar...`
					: "Mengompresi gambar..."
				: activeCount > 1
					? `Menyiapkan ${activeCount} gambar...`
					: "Menyiapkan gambar...";

	return (
		<>
			{activeCount > 0 && (
				<output className="border-border bg-muted/50 text-muted-foreground flex shrink-0 items-center gap-2 border-b px-3 py-1.5 text-xs">
					<Spinner className="size-3.5" />
					<span>{statusLabel}</span>
				</output>
			)}
			{state.errors.length > 0 && (
				<div
					role="alert"
					className="border-border bg-destructive/10 text-destructive flex shrink-0 items-start justify-between gap-2 border-b px-3 py-1.5 text-xs"
				>
					<div className="flex flex-col gap-0.5">
						{state.errors.map((uploadError) => (
							<span key={uploadError.id}>
								{uploadError.fileName ? `${uploadError.fileName}: ${uploadError.reason}` : uploadError.reason}
							</span>
						))}
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label="Tutup pesan error"
						title="Tutup"
						onClick={onDismissErrors}
						className="text-destructive hover:bg-destructive/15 hover:text-destructive shrink-0"
					>
						<XIcon className="size-3.5" />
					</Button>
				</div>
			)}
		</>
	);
}

function updateUploadPhaseCount(
	state: EditorUploadState,
	from: "pending" | "compressing" | "uploading",
	to?: "compressing" | "uploading",
): EditorUploadState {
	const next = { ...state };
	if (from === "pending") next.pendingCount = Math.max(0, next.pendingCount - 1);
	else if (from === "compressing") next.compressingCount = Math.max(0, next.compressingCount - 1);
	else next.uploadingCount = Math.max(0, next.uploadingCount - 1);

	if (to === "compressing") next.compressingCount += 1;
	else if (to === "uploading") next.uploadingCount += 1;
	return next;
}

export default function TiptapSimpleEditor({
	content,
	onChange,
	onUploadingChange,
	label,
	toolbarActions,
	showUploadInfo = true,
}: TiptapSimpleEditorProps) {
	const [uploadState, setUploadState] = useState<EditorUploadState>(IDLE_UPLOAD_STATE);
	const editorRef = useRef<Editor | null>(null);
	const trackedPositionsRef = useRef(new Set<TrackedPosition>());
	const activeUploadsRef = useRef(0);
	const activeBatchFilesRef = useRef(0);
	const sessionTotalFilesRef = useRef(0);
	const nextErrorIdRef = useRef(1);
	const onUploadingChangeRef = useRef(onUploadingChange);
	const uploadFilesRef = useRef<(files: File[], initialPosition: number) => Promise<void>>(async () => {});

	useEffect(() => {
		onUploadingChangeRef.current = onUploadingChange;
	}, [onUploadingChange]);

	const beginUpload = useCallback(() => {
		const nextCount = activeUploadsRef.current + 1;
		activeUploadsRef.current = nextCount;
		if (nextCount === 1) {
			onUploadingChangeRef.current?.(true);
		}
	}, []);

	const endUpload = useCallback(() => {
		const nextCount = Math.max(0, activeUploadsRef.current - 1);
		activeUploadsRef.current = nextCount;
		if (nextCount === 0) {
			onUploadingChangeRef.current?.(false);
		}
	}, []);

	useEffect(() => {
		return () => {
			if (activeUploadsRef.current > 0) {
				activeUploadsRef.current = 0;
				onUploadingChangeRef.current?.(false);
			}
		};
	}, []);

	const editor = useEditor({
		immediatelyRender: false,
		editorProps: {
			attributes: {
				autocomplete: "off",
				autocorrect: "off",
				autocapitalize: "off",
				"aria-label": label,
				class: "tiptap min-h-[200px] px-4 py-3 text-sm focus:outline-none",
			},
			...(FEATURE_FLAGS.directImageUpload
				? {
						handlePaste: (view, event) => {
							const html = event.clipboardData?.getData("text/html") ?? "";
							if (hasMeaningfulHtmlBeyondSingleImage(html)) return false;
							const files = getImageFiles(event.clipboardData?.files);
							if (files.length === 0) return false;
							const pastePosition = view.state.selection.to;
							event.preventDefault();
							void uploadFilesRef.current(files, pastePosition);
							return true;
						},
						handleDrop: (view, event, _slice, moved) => {
							if (moved || view.dragging) return false;
							const files = getImageFiles(event.dataTransfer?.files);
							if (files.length === 0) return false;
							const dropPosition =
								view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.to;
							event.preventDefault();
							void uploadFilesRef.current(files, dropPosition);
							return true;
						},
					}
				: null),
		},
		extensions: TIPTAP_EXTENSIONS,
		content,
		onUpdate: ({ editor: current }) => {
			onChange?.(current.getJSON());
		},
	});

	useEffect(() => {
		editorRef.current = editor;
	}, [editor]);

	useEffect(() => {
		if (!editor) return;
		const handleTransaction = ({
			transaction,
		}: {
			transaction: { docChanged: boolean; mapping: { map: (pos: number, assoc?: number) => number } };
		}) => {
			if (!transaction.docChanged || trackedPositionsRef.current.size === 0) return;
			for (const anchor of trackedPositionsRef.current) {
				anchor.pos = transaction.mapping.map(anchor.pos, 1);
			}
		};
		editor.on("transaction", handleTransaction);
		return () => {
			editor.off("transaction", handleTransaction);
		};
	}, [editor]);

	useEffect(() => {
		uploadFilesRef.current = async (files: File[], initialPosition: number) => {
			const activeEditor = editorRef.current;
			if (!activeEditor || activeEditor.isDestroyed || files.length === 0) return;

			const anchor: TrackedPosition = { pos: initialPosition };
			trackedPositionsRef.current.add(anchor);
			beginUpload();
			activeBatchFilesRef.current += files.length;
			sessionTotalFilesRef.current += files.length;

			setUploadState((currentState) => {
				const wasIdle = currentState.pendingCount + currentState.compressingCount + currentState.uploadingCount === 0;
				return {
					pendingCount: currentState.pendingCount + files.length,
					compressingCount: currentState.compressingCount,
					uploadingCount: currentState.uploadingCount,
					errors: wasIdle ? [] : currentState.errors,
				};
			});

			try {
				for (const file of files) {
					let phase: "pending" | "compressing" | "uploading" = "pending";
					let fileError: string | undefined;

					try {
						const uploaded = await uploadQuestionImage(file, (nextPhase) => {
							if (phase === nextPhase) return;
							const previousPhase = phase;
							phase = nextPhase;
							setUploadState((currentState) => updateUploadPhaseCount(currentState, previousPhase, nextPhase));
						});

						if (!uploaded.ok) {
							if (!uploaded.aborted) {
								fileError = uploaded.error;
							}
						} else if (!activeEditor.isDestroyed) {
							anchor.pos = insertImageAtPosition(activeEditor, anchor.pos, uploaded.url, {
								focus: false,
								updateSelection: false,
							});
						}
					} catch {
						fileError = "Gagal mengunggah gambar. Periksa koneksi internet lalu coba lagi.";
					} finally {
						const finishedPhase = phase;
						const uploadError = fileError
							? {
									id: nextErrorIdRef.current++,
									fileName: sessionTotalFilesRef.current > 1 ? file.name : undefined,
									reason: fileError,
								}
							: undefined;
						activeBatchFilesRef.current = Math.max(0, activeBatchFilesRef.current - 1);
						if (activeBatchFilesRef.current === 0) {
							sessionTotalFilesRef.current = 0;
						}
						setUploadState((currentState) => {
							const next = updateUploadPhaseCount(currentState, finishedPhase);
							if (uploadError) {
								next.errors = [...next.errors, uploadError];
							}
							return next;
						});
					}
				}
			} finally {
				trackedPositionsRef.current.delete(anchor);
				endUpload();
			}
		};
	}, [beginUpload, endUpload]);

	useEffect(() => {
		if (editor && content !== undefined) {
			if (JSON.stringify(editor.getJSON()) !== JSON.stringify(content)) {
				editor.commands.setContent(content, { emitUpdate: false });
			}
		}
	}, [content, editor]);

	return (
		<div className="flex flex-col gap-2">
			<link rel="stylesheet" href={katexCss} precedence="default" />
			{FEATURE_FLAGS.directImageUpload && showUploadInfo && (
				<Alert variant="info">
					<InfoIcon />
					<AlertDescription>
						Gambar kini bisa diunggah langsung. Klik ikon gambar, tempel, atau seret gambar ke editor.
					</AlertDescription>
				</Alert>
			)}
			<fieldset
				aria-label={label}
				className="border-input m-0 flex max-h-[460px] min-h-[240px] w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-white p-0"
			>
				{editor && (
					<EditorToolbar editor={editor} actions={toolbarActions} onUploadStart={beginUpload} onUploadEnd={endUpload} />
				)}
				{FEATURE_FLAGS.directImageUpload && (
					<EditorUploadStatus
						state={uploadState}
						onDismissErrors={() => setUploadState((currentState) => ({ ...currentState, errors: [] }))}
					/>
				)}
				<div className="min-h-0 flex-1 overflow-y-auto">
					<EditorContent editor={editor} />
				</div>
			</fieldset>
		</div>
	);
}
