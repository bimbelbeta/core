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
} from "@phosphor-icons/react";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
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
import { cn } from "@/lib/utils";
import { createTiptapExtensions } from "./extensions";
import "./tiptap-styles.css";

interface TiptapSimpleEditorProps {
	content?: Record<string, unknown>;
	onChange?: (content: Record<string, unknown>) => void;
	label: string;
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

export default function TiptapSimpleEditor({ content, onChange, label }: TiptapSimpleEditorProps) {
	const [linkOpen, setLinkOpen] = useState(false);
	const [linkUrl, setLinkUrl] = useState("");
	const [imageOpen, setImageOpen] = useState(false);
	const [imageUrl, setImageUrl] = useState("");

	const editor = useEditor({
		immediatelyRender: false,
		editorProps: {
			attributes: {
				autocomplete: "off",
				autocorrect: "off",
				autocapitalize: "off",
				"aria-label": label,
				class: "tiptap min-h-[120px] px-3 py-2 text-sm focus:outline-none",
			},
		},
		extensions: createTiptapExtensions(true),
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

	const applyLink = () => {
		if (!editor) return;
		const trimmed = linkUrl.trim();
		if (trimmed) {
			editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
		} else {
			editor.chain().focus().unsetLink().run();
		}
		setLinkOpen(false);
	};

	const applyImage = () => {
		if (!editor) return;
		const trimmed = imageUrl.trim();
		if (trimmed) {
			editor.chain().focus().setImage({ src: trimmed }).run();
		}
		setImageUrl("");
		setImageOpen(false);
	};

	return (
		<fieldset
			aria-label={label}
			className="border-input bg-background m-0 flex max-h-[400px] min-h-[160px] w-full min-w-0 flex-col overflow-hidden rounded-md border p-0"
		>
			{editor && (
				<div className="border-border bg-muted/30 flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
					<ToolbarButton
						label="Undo"
						disabled={!editor.can().undo()}
						onClick={() => editor.chain().focus().undo().run()}
					>
						<ArrowCounterClockwiseIcon />
					</ToolbarButton>
					<ToolbarButton
						label="Redo"
						disabled={!editor.can().redo()}
						onClick={() => editor.chain().focus().redo().run()}
					>
						<ArrowClockwiseIcon />
					</ToolbarButton>

					<Separator orientation="vertical" className="mx-1 h-5" />

					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label="Heading"
								title="Heading"
								className={cn(editor.isActive("heading") && "bg-muted text-foreground")}
							>
								<TextHIcon />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start">
							{HEADING_LEVELS.map((level) => (
								<DropdownMenuItem
									key={level}
									onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
									className={cn(editor.isActive("heading", { level }) && "bg-muted font-semibold")}
								>
									Heading {level}
								</DropdownMenuItem>
							))}
						</DropdownMenuContent>
					</DropdownMenu>

					<DropdownMenu>
						<DropdownMenuTrigger asChild>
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
							>
								<ListBulletsIcon />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start">
							<DropdownMenuItem onClick={() => editor.chain().focus().toggleBulletList().run()}>
								<ListBulletsIcon /> Bullet List
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => editor.chain().focus().toggleOrderedList().run()}>
								<ListNumbersIcon /> Ordered List
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => editor.chain().focus().toggleTaskList().run()}>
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

					<Popover>
						<PopoverTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label="Highlight"
								title="Highlight"
								className={cn(editor.isActive("highlight") && "bg-muted text-foreground")}
							>
								<HighlighterIcon />
							</Button>
						</PopoverTrigger>
						<PopoverContent className="flex w-auto items-center gap-1.5 p-2">
							{HIGHLIGHT_COLORS.map((color) => (
								<button
									key={color.value}
									type="button"
									aria-label={color.label}
									title={color.label}
									onClick={() => editor.chain().focus().toggleHighlight({ color: color.value }).run()}
									className="border-border size-5 cursor-pointer rounded-full border"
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

					<Popover
						open={linkOpen}
						onOpenChange={(open) => {
							setLinkOpen(open);
							if (open) {
								const href = editor.getAttributes("link").href;
								setLinkUrl(typeof href === "string" ? href : "");
							}
						}}
					>
						<PopoverTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label="Link"
								title="Link"
								className={cn(editor.isActive("link") && "bg-muted text-foreground")}
							>
								<LinkIcon />
							</Button>
						</PopoverTrigger>
						<PopoverContent className="flex w-72 items-center gap-1.5 p-2">
							<Input
								type="url"
								placeholder="https://..."
								value={linkUrl}
								onChange={(e) => setLinkUrl(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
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

					<Popover open={imageOpen} onOpenChange={setImageOpen}>
						<PopoverTrigger asChild>
							<Button type="button" variant="ghost" size="icon-xs" aria-label="Sisipkan gambar" title="Sisipkan gambar">
								<ImageIcon />
							</Button>
						</PopoverTrigger>
						<PopoverContent className="flex w-72 items-center gap-1.5 p-2">
							<Input
								type="url"
								placeholder="URL gambar..."
								value={imageUrl}
								onChange={(e) => setImageUrl(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
										applyImage();
									}
								}}
								className="h-8 text-xs"
							/>
							<Button type="button" size="xs" onClick={applyImage}>
								Tambah
							</Button>
						</PopoverContent>
					</Popover>
				</div>
			)}

			<div className="flex-1 overflow-y-auto">
				<EditorContent editor={editor} />
			</div>
		</fieldset>
	);
}
