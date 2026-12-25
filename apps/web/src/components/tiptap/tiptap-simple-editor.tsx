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
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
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
import { Toggle, ToggleGroup } from "@/components/ui/toggle";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { TIPTAP_EXTENSIONS } from "./extensions";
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

type ImageSubmitState =
	{ status: "idle" } | { status: "checking" } | { status: "uploading" } | { status: "error"; message: string };

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

function getImageRejectionMessage(rejected: readonly FileRejection[]): string {
	const reasons = rejected[0]?.reasons ?? [];
	if (reasons.includes("file-type")) return "File harus berupa gambar.";
	if (reasons.includes("file-too-large")) return "Ukuran gambar maksimal 5 MB.";
	return "File gambar tidak valid.";
}

async function uploadQuestionImage(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
	const upload = await orpc.admin.tryout.questions.createImageUpload
		.call({ name: file.name, size: file.size, type: file.type })
		.catch(() => undefined);
	if (!upload) {
		return { ok: false, error: "Gagal menyiapkan unggahan gambar." };
	}

	const putResponse = await fetch(upload.uploadUrl, {
		method: "PUT",
		headers: { "Content-Type": file.type },
		body: file,
	});

	if (!putResponse.ok) {
		return { ok: false, error: "Gagal mengunggah gambar ke server penyimpanan." };
	}

	return { ok: true, url: upload.url };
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

	const handleFileSelected = async (file: File) => {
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
				<FileInput
					accept="image/*"
					maxSize={MAX_IMAGE_SIZE_BYTES}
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
						{imageSubmitState.status === "uploading" ? "Mengunggah..." : "Unggah gambar (maks. 5 MB)"}
					</FileInputTrigger>
				</FileInput>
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
		superscript: editor.isActive("superscript"),
		subscript: editor.isActive("subscript"),
		alignment: ALIGNMENTS.find((item) => editor.isActive({ textAlign: item.value }))?.value,
	};
}

function EditorToolbar({ editor, actions }: { editor: Editor; actions?: React.ReactNode }) {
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

			<ImagePopover editor={editor} />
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

export default function TiptapSimpleEditor({ content, onChange, label, toolbarActions }: TiptapSimpleEditorProps) {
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
		extensions: TIPTAP_EXTENSIONS,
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
			<div className="min-h-0 flex-1 overflow-y-auto">
				<EditorContent editor={editor} />
			</div>
		</fieldset>
	);
}
