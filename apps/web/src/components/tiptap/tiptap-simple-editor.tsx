import {
	ArrowClockwiseIcon,
	ArrowCounterClockwiseIcon,
	CheckSquareIcon,
	CodeBlockIcon,
	CodeIcon,
	HighlighterIcon,
	ImageIcon,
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
} from "@phosphor-icons/react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { getApiUrl } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { createTiptapExtensions } from "./extensions";
import { ImageGalleryDialog } from "./image-gallery-dialog";
import { normalizeImageUrl, probeImageUrl } from "./image-url";
import "./tiptap-styles.css";

interface TiptapSimpleEditorProps {
	content?: Record<string, unknown>;
	onChange?: (content: Record<string, unknown>) => void;
	label: string;
	toolbarActions?: React.ReactNode;
}

const HIGHLIGHT_COLORS = [
	{ label: "Kuning", value: "#fef08a" },
	{ label: "Hijau", value: "#bbf7d0" },
	{ label: "Biru", value: "#bfdbfe" },
	{ label: "Merah Muda", value: "#fbcfe8" },
	{ label: "Oranye", value: "#fed7aa" },
] as const;

const HEADING_LEVELS = [1, 2, 3, 4] as const;

function ToolbarButton({
	active,
	disabled,
	label,
	onClick,
	children,
}: {
	active?: boolean;
	disabled?: boolean;
	label: string;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<Button
			type="button"
			variant="ghost"
			size="icon-xs"
			aria-label={label}
			title={label}
			disabled={disabled}
			onClick={onClick}
			className={cn(active && "bg-muted text-foreground")}
		>
			{children}
		</Button>
	);
}

type ImageSubmitState =
	{ status: "idle" } | { status: "checking" } | { status: "uploading" } | { status: "error"; message: string };

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

function isUploadResponse(value: unknown): value is {
	files?: Array<{ signedUrl?: string; headers?: Record<string, string> }>;
	error?: { message?: string };
} {
	return typeof value === "object" && value !== null;
}

async function uploadQuestionImage(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
	if (!file.type.startsWith("image/")) {
		return { ok: false, error: "File harus berupa gambar." };
	}
	if (file.size > MAX_IMAGE_SIZE_BYTES) {
		return { ok: false, error: "Ukuran gambar maksimal 5 MB." };
	}

	const signResponse = await fetch(`${getApiUrl()}/upload`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			route: "question",
			files: [{ name: file.name, size: file.size, type: file.type }],
		}),
	});

	let payload: unknown;
	try {
		payload = await signResponse.json();
	} catch {
		payload = null;
	}

	if (!signResponse.ok || !isUploadResponse(payload)) {
		const message = isUploadResponse(payload) ? payload.error?.message : undefined;
		return { ok: false, error: message || "Gagal menyiapkan unggahan gambar." };
	}

	const entry = payload.files?.[0];
	if (!entry?.signedUrl) {
		return { ok: false, error: "URL unggahan gambar tidak tersedia." };
	}

	const putResponse = await fetch(entry.signedUrl, {
		method: "PUT",
		headers: {
			"Content-Type": file.type,
			...entry.headers,
		},
		body: file,
	});

	if (!putResponse.ok) {
		return { ok: false, error: "Gagal mengunggah gambar ke server penyimpanan." };
	}

	const parsed = new URL(entry.signedUrl);
	return { ok: true, url: `${parsed.origin}${parsed.pathname}` };
}

function HighlightPopover({ editor }: { editor: Editor }) {
	return (
		<Popover>
			<PopoverTrigger
				render={
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label="Highlight"
						title="Highlight"
						className={cn(editor.isActive("highlight") && "bg-muted text-foreground")}
					/>
				}
			>
				<HighlighterIcon />
			</PopoverTrigger>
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

function LinkPopover({ editor }: { editor: Editor }) {
	const [linkOpen, setLinkOpen] = useState(false);
	const [linkUrl, setLinkUrl] = useState("");

	const applyLink = () => {
		const trimmed = linkUrl.trim();
		if (trimmed) {
			editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
		} else {
			editor.chain().focus().unsetLink().run();
		}
		setLinkOpen(false);
	};

	return (
		<Popover
			open={linkOpen}
			onOpenChange={(open) => {
				setLinkOpen(open);
				if (open) {
					const href: unknown = editor.getAttributes("link").href;
					setLinkUrl(typeof href === "string" ? href : "");
				}
			}}
		>
			<PopoverTrigger
				render={
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label="Link"
						title="Link"
						className={cn(editor.isActive("link") && "bg-muted text-foreground")}
					/>
				}
			>
				<LinkIcon />
			</PopoverTrigger>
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
				{editor.isActive("link") && (
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label="Hapus link"
						onClick={() => {
							editor.chain().focus().unsetLink().run();
							setLinkOpen(false);
						}}
					>
						<TrashIcon />
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);
}

function ImagePopover({ editor }: { editor: Editor }) {
	const [imageOpen, setImageOpen] = useState(false);
	const [imageUrl, setImageUrl] = useState("");
	const [imageSubmitState, setImageSubmitState] = useState<ImageSubmitState>({ status: "idle" });
	const imageProbeIdRef = useRef(0);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handleImageOpenChange = (open: boolean) => {
		setImageOpen(open);
		if (!open) {
			imageProbeIdRef.current += 1;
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

		editor.chain().focus().setImage({ src: probed.url }).run();
		setImageUrl("");
		setImageSubmitState({ status: "idle" });
		setImageOpen(false);
	};

	const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		const requestId = imageProbeIdRef.current + 1;
		imageProbeIdRef.current = requestId;
		setImageSubmitState({ status: "uploading" });

		try {
			const uploaded = await uploadQuestionImage(file);
			if (imageProbeIdRef.current !== requestId) {
				return;
			}
			if (!uploaded.ok) {
				setImageSubmitState({ status: "error", message: uploaded.error });
				return;
			}

			editor.chain().focus().setImage({ src: uploaded.url }).run();
			setImageUrl("");
			setImageSubmitState({ status: "idle" });
			setImageOpen(false);
		} catch {
			if (imageProbeIdRef.current === requestId) {
				setImageSubmitState({ status: "error", message: "Terjadi kesalahan saat mengunggah gambar." });
			}
		}
	};

	const isBusy = imageSubmitState.status === "checking" || imageSubmitState.status === "uploading";

	return (
		<Popover open={imageOpen} onOpenChange={handleImageOpenChange}>
			<PopoverTrigger
				render={
					<Button type="button" variant="ghost" size="icon-xs" aria-label="Sisipkan gambar" title="Sisipkan gambar" />
				}
			>
				<ImageIcon />
			</PopoverTrigger>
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
				<div className="flex items-center gap-2">
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						className="sr-only"
						onChange={(event) => void handleFileChange(event)}
					/>
					<Button
						type="button"
						variant="outline"
						size="xs"
						className="w-full"
						disabled={isBusy}
						onClick={() => fileInputRef.current?.click()}
					>
						<UploadSimpleIcon className="size-3.5" />
						{imageSubmitState.status === "uploading" ? "Mengunggah..." : "Unggah Gambar (Maks. 5 MB)"}
					</Button>
				</div>
				{imageSubmitState.status === "error" && (
					<p role="alert" className="text-destructive text-xs leading-snug">
						{imageSubmitState.message}
					</p>
				)}
			</PopoverContent>
		</Popover>
	);
}

function EditorToolbar({ editor, actions }: { editor: Editor; actions?: React.ReactNode }) {
	return (
		<div className="border-border flex flex-wrap items-center gap-0.5 border-b bg-white px-2 py-1.5">
			<ToolbarButton label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
				<ArrowCounterClockwiseIcon />
			</ToolbarButton>
			<ToolbarButton label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
				<ArrowClockwiseIcon />
			</ToolbarButton>

			<Separator orientation="vertical" className="mx-1 h-5" />

			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Heading"
							title="Heading"
							className={cn(editor.isActive("heading") && "bg-muted text-foreground")}
						/>
					}
				>
					<TextHIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start">
					{HEADING_LEVELS.map((level) => (
						<DropdownMenuItem
							key={level}
							onSelect={() => editor.chain().focus().toggleHeading({ level }).run()}
							className={cn(editor.isActive("heading", { level }) && "bg-muted font-semibold")}
						>
							Heading {level}
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>

			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="List"
							title="List"
							className={cn(
								(editor.isActive("bulletList") || editor.isActive("orderedList") || editor.isActive("taskList")) &&
									"bg-muted text-foreground",
							)}
						/>
					}
				>
					<ListBulletsIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start">
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleBulletList().run()}>
						<ListBulletsIcon /> Bullet List
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleOrderedList().run()}>
						<ListNumbersIcon /> Ordered List
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => editor.chain().focus().toggleTaskList().run()}>
						<CheckSquareIcon /> Task List
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<ToolbarButton
				label="Blockquote"
				active={editor.isActive("blockquote")}
				onClick={() => editor.chain().focus().toggleBlockquote().run()}
			>
				<QuotesIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Code Block"
				active={editor.isActive("codeBlock")}
				onClick={() => editor.chain().focus().toggleCodeBlock().run()}
			>
				<CodeBlockIcon />
			</ToolbarButton>

			<Separator orientation="vertical" className="mx-1 h-5" />

			<ToolbarButton
				label="Bold"
				active={editor.isActive("bold")}
				onClick={() => editor.chain().focus().toggleBold().run()}
			>
				<TextBIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Italic"
				active={editor.isActive("italic")}
				onClick={() => editor.chain().focus().toggleItalic().run()}
			>
				<TextItalicIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Strikethrough"
				active={editor.isActive("strike")}
				onClick={() => editor.chain().focus().toggleStrike().run()}
			>
				<TextStrikethroughIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Code"
				active={editor.isActive("code")}
				onClick={() => editor.chain().focus().toggleCode().run()}
			>
				<CodeIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Underline"
				active={editor.isActive("underline")}
				onClick={() => editor.chain().focus().toggleUnderline().run()}
			>
				<TextUnderlineIcon />
			</ToolbarButton>

			<HighlightPopover editor={editor} />
			<LinkPopover editor={editor} />

			<Separator orientation="vertical" className="mx-1 h-5" />

			<ToolbarButton
				label="Superscript"
				active={editor.isActive("superscript")}
				onClick={() => editor.chain().focus().toggleSuperscript().run()}
			>
				<TextSuperscriptIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Subscript"
				active={editor.isActive("subscript")}
				onClick={() => editor.chain().focus().toggleSubscript().run()}
			>
				<TextSubscriptIcon />
			</ToolbarButton>

			<Separator orientation="vertical" className="mx-1 h-5" />

			<ToolbarButton
				label="Rata kiri"
				active={editor.isActive({ textAlign: "left" })}
				onClick={() => editor.chain().focus().setTextAlign("left").run()}
			>
				<TextAlignLeftIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Rata tengah"
				active={editor.isActive({ textAlign: "center" })}
				onClick={() => editor.chain().focus().setTextAlign("center").run()}
			>
				<TextAlignCenterIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Rata kanan"
				active={editor.isActive({ textAlign: "right" })}
				onClick={() => editor.chain().focus().setTextAlign("right").run()}
			>
				<TextAlignRightIcon />
			</ToolbarButton>
			<ToolbarButton
				label="Rata kiri-kanan"
				active={editor.isActive({ textAlign: "justify" })}
				onClick={() => editor.chain().focus().setTextAlign("justify").run()}
			>
				<TextAlignJustifyIcon />
			</ToolbarButton>

			<Separator orientation="vertical" className="mx-1 h-5" />

			<ImagePopover editor={editor} />
			<ImageGalleryDialog editor={editor} />

			{actions && (
				<>
					<Separator orientation="vertical" className="mx-1 h-5" />
					{actions}
				</>
			)}
		</div>
	);
}

export default function TiptapSimpleEditor({ content, onChange, label, toolbarActions }: TiptapSimpleEditorProps) {
	const extensions = useMemo(() => createTiptapExtensions(true), []);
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
		},
		extensions,
		content,
		onUpdate: ({ editor: current }) => {
			onChange?.(current.getJSON());
		},
	});

	useEffect(() => {
		if (editor && content !== undefined) {
			if (JSON.stringify(editor.getJSON()) !== JSON.stringify(content)) {
				editor.commands.setContent(content, { emitUpdate: false });
			}
		}
	}, [content, editor]);

	return (
		<fieldset
			aria-label={label}
			className="border-input m-0 flex max-h-[460px] min-h-[240px] w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-white p-0"
		>
			{editor && <EditorToolbar editor={editor} actions={toolbarActions} />}
			<div className="flex-1 overflow-y-auto">
				<EditorContent editor={editor} />
			</div>
		</fieldset>
	);
}
