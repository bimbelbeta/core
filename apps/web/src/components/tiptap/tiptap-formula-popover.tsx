import { MathOperationsIcon, TrashIcon } from "@phosphor-icons/react";
import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, Selection } from "@tiptap/pm/state";
import type { EditorState } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import katex from "katex";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Toggle, ToggleGroup } from "@/components/ui/toggle";
import { ToolbarButton } from "@/components/ui/toolbar";
import { cn } from "@/lib/utils";
import TiptapFormula from "./tiptap-formula";

const FORMULA_CLICK_PLUGIN = new PluginKey("formulaClick");

/** Marks a part of a template that is still to be filled in. */
const SLOT = "□";
const SLOT_LATEX = String.raw`\square `;

/** Selected text goes into the first slot, or into the last when that one holds the expression. */
const FORMULA_TEMPLATES = [
	{ label: "Pecahan", latex: "\\frac{□}{□}", icon: "\\frac{a}{b}" },
	{ label: "Akar", latex: "\\sqrt{□}", icon: "\\sqrt{x}" },
	{ label: "Pangkat", latex: "□^{□}", icon: "x^{2}" },
	{ label: "Integral", latex: "\\int_{□}^{□} □ \\, dx", icon: "\\int", wrapsLast: true },
	{ label: "Limit", latex: "\\lim_{x \\to □} □", icon: "\\lim", wrapsLast: true },
	{ label: "Sigma", latex: "\\sum_{i=□}^{□} □", icon: "\\sum", wrapsLast: true },
	{
		label: "Matriks",
		latex: "\\begin{bmatrix} □ & □ \\\\ □ & □ \\end{bmatrix}",
		icon: "\\footnotesize\\left[\\begin{smallmatrix} a & b \\\\ c & d \\end{smallmatrix}\\right]",
	},
];

const NEW_FORMULA = { latex: "", isBlock: false, isEditing: false };

function isFormula(node: Node) {
	return node.type.name === "inlineMath" || node.type.name === "blockMath";
}

function readSelectedFormula({ selection }: EditorState) {
	if (!(selection instanceof NodeSelection) || !isFormula(selection.node)) return NEW_FORMULA;
	const { attrs, type } = selection.node;
	return { latex: String(attrs.latex), isBlock: type.name === "blockMath", isEditing: true };
}

/**
 * Reads what an admin types the way they mean it. LaTeX would treat `%` as the start of a comment and drop the rest,
 * and would raise only the first character of `x^10` or `x^-2`.
 */
function normalizeLatex(input: string) {
	return input.replaceAll(/\\.|%|([\^_])(-\d+|\d{2,})/gs, (match, script?: string, digits?: string) =>
		match === "%" ? String.raw`\%` : script ? `${script}{${digits}}` : match,
	);
}

function isValidLatex(latex: string, isBlock: boolean) {
	try {
		katex.renderToString(latex, { displayMode: isBlock });
		return true;
	} catch {
		return false;
	}
}

function selectNextSlot(textarea: HTMLTextAreaElement, from: number) {
	const nextPosition = textarea.value.indexOf(SLOT, from);
	const position = nextPosition === -1 ? textarea.value.indexOf(SLOT) : nextPosition;
	if (position === -1) return false;
	textarea.setSelectionRange(position, position + SLOT.length);
	return true;
}

/** Lets typing replace a slot that was clicked or tapped, since phones have no Tab key. */
function selectSlotAtCaret(textarea: HTMLTextAreaElement) {
	const { selectionStart, selectionEnd, value } = textarea;
	if (selectionStart !== selectionEnd) return;
	const position = value.slice(0, selectionStart).endsWith(SLOT) ? selectionStart - SLOT.length : selectionStart;
	if (value.startsWith(SLOT, position)) textarea.setSelectionRange(position, position + SLOT.length);
}

function saveFormula(editor: Editor, latex: string, isBlock: boolean) {
	const { from, to } = editor.state.selection;
	editor
		.chain()
		.focus()
		.insertContentAt(
			{ from: readSelectedFormula(editor.state).isEditing ? from : to, to },
			{ type: isBlock ? "blockMath" : "inlineMath", attrs: { latex } },
		)
		.run();
	// Runs on its own because the editor adds the paragraph after a last block only once the insert is done.
	editor.commands.command(({ tr }) => {
		const nextText = Selection.findFrom(tr.doc.resolve(tr.selection.to), 1, true);
		if (nextText) tr.setSelection(nextText);
		return true;
	});
}

export function FormulaPopover({ editor, isActive }: { editor: Editor; isActive: boolean }) {
	const [isOpen, setIsOpen] = useState(false);
	const [anchor, setAnchor] = useState<Element | null>(null);
	const [formula, setFormula] = useState(NEW_FORMULA);
	const inputRef = useRef<HTMLTextAreaElement>(null);

	const { latex: input, isBlock, isEditing } = formula;
	const hasEmptySlot = input.includes(SLOT);
	const latex = normalizeLatex(input).replaceAll(SLOT, SLOT_LATEX);
	const isValid = isValidLatex(latex, isBlock);
	const canSave = isValid && !hasEmptySlot && latex.trim() !== "";

	useEffect(() => {
		editor.registerPlugin(
			new Plugin({
				key: FORMULA_CLICK_PLUGIN,
				props: {
					handleDOMEvents: {
						// `handleClickOn` skips the first click on a formula, because the editor already selects it on mouse down.
						click: (view, event) => {
							const element = event.target instanceof Element && event.target.closest(".tiptap-mathematics-render");
							if (!element) return false;
							const position = view.posAtDOM(element, 0);
							view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, position)));
							setAnchor(element);
							setFormula(readSelectedFormula(view.state));
							setIsOpen(true);
							return true;
						},
					},
				},
			}),
		);
		return () => {
			editor.unregisterPlugin(FORMULA_CLICK_PLUGIN);
		};
	}, [editor]);

	const applyFormula = () => {
		if (!canSave) return;
		saveFormula(editor, latex.trim(), isBlock);
		setIsOpen(false);
	};

	const insertTemplate = (template: (typeof FORMULA_TEMPLATES)[number]) => {
		const textarea = inputRef.current;
		if (!textarea) return;
		const { selectionStart, selectionEnd, value } = textarea;
		const selected = value.slice(selectionStart, selectionEnd) || SLOT;
		const slot = template.wrapsLast ? template.latex.lastIndexOf(SLOT) : template.latex.indexOf(SLOT);
		const latexToInsert = template.latex.slice(0, slot) + selected + template.latex.slice(slot + SLOT.length);
		textarea.setRangeText(latexToInsert, selectionStart, selectionEnd, "end");
		textarea.dispatchEvent(new Event("input", { bubbles: true }));
		textarea.focus();
		selectNextSlot(textarea, selectionStart);
	};

	return (
		<Popover
			open={isOpen}
			onOpenChange={(nextOpen) => {
				setIsOpen(nextOpen);
				if (nextOpen) {
					setAnchor(null);
					setFormula(readSelectedFormula(editor.state));
				}
			}}
		>
			<ToolbarButton
				render={<PopoverTrigger />}
				aria-label="Rumus matematika"
				title="Rumus matematika"
				className={cn(isActive && "bg-muted text-foreground")}
			>
				<MathOperationsIcon />
			</ToolbarButton>
			<PopoverContent
				anchor={anchor}
				initialFocus={() => inputRef.current}
				className="not-sheet:w-92 flex max-w-full flex-col gap-2 p-2.5"
			>
				<div className="flex items-center justify-between gap-0.5 overflow-x-auto overscroll-x-contain">
					{FORMULA_TEMPLATES.map((template) => (
						<Button
							key={template.label}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={template.label}
							title={template.label}
							onClick={() => insertTemplate(template)}
						>
							<TiptapFormula latex={template.icon} isBlock={false} />
						</Button>
					))}
				</div>
				<Textarea
					ref={inputRef}
					size="sm"
					aria-label="LaTeX"
					placeholder="\frac{a}{b}"
					spellCheck={false}
					autoCapitalize="off"
					value={input}
					onChange={(event) => setFormula({ ...formula, latex: event.target.value })}
					onClick={(event) => selectSlotAtCaret(event.currentTarget)}
					onKeyDown={(event) => {
						if (event.key === "Enter" && !event.shiftKey) {
							event.preventDefault();
							applyFormula();
						}
						if (event.key === "Tab" && !event.shiftKey) {
							if (selectNextSlot(event.currentTarget, event.currentTarget.selectionEnd)) event.preventDefault();
						}
					}}
					className="font-mono"
				/>
				<div
					className={cn(
						"tiptap bg-muted/50 flex min-h-20 flex-col justify-center overflow-x-auto overscroll-x-contain rounded-md px-3 text-center text-sm",
						isBlock && isValid && hasEmptySlot && "pb-4",
					)}
				>
					{isValid ? (
						<>
							<TiptapFormula latex={latex} isBlock={isBlock} />
							{hasEmptySlot && (
								<p className="text-muted-foreground text-xs">Isi atau hapus kotak {SLOT} yang masih kosong.</p>
							)}
						</>
					) : (
						<p role="alert" className="text-destructive text-xs leading-snug">
							LaTeX belum bisa dibaca. Periksa kurung kurawal dan nama perintahnya.
						</p>
					)}
				</div>
				<div className="flex flex-wrap items-center justify-between gap-1.5">
					<ToggleGroup
						aria-label="Letak rumus"
						deselectable={false}
						value={[isBlock ? "block" : "inline"]}
						onValueChange={([next]) => setFormula({ ...formula, isBlock: next === "block" })}
					>
						<Toggle
							value="inline"
							variant="ghost"
							size="xs"
							className="data-pressed:bg-primary/10 data-pressed:text-primary"
						>
							Dalam teks
						</Toggle>
						<Toggle
							value="block"
							variant="ghost"
							size="xs"
							className="data-pressed:bg-primary/10 data-pressed:text-primary"
						>
							Baris sendiri
						</Toggle>
					</ToggleGroup>
					<div className="ml-auto flex items-center gap-1.5">
						{isEditing && (
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label="Hapus rumus"
								title="Hapus rumus"
								onClick={() => {
									editor.chain().focus().deleteSelection().run();
									setIsOpen(false);
								}}
							>
								<TrashIcon />
							</Button>
						)}
						<Button type="button" size="xs" disabled={!canSave} onClick={applyFormula}>
							{isEditing ? "Simpan rumus" : "Tambah rumus"}
						</Button>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}
